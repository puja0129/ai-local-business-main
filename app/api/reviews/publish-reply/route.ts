import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { replyToReview, deleteReviewReply, isGBPConfigured, sanitizeId, GBPApiError } from "@/lib/google-business";
import {
  replyToStoredReview,
  deleteStoredReviewReply,
  getStoredBusiness,
  getValidAccessToken,
  getStoreForUser,
} from "@/lib/business-store";
import { recordAuditLog } from "@/lib/services/audit-service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      reviewId,
      reviewGoogleId,
      replyText,
      tone,
    } = body;

    if (!reviewId || !replyText?.trim()) {
      return NextResponse.json(
        { error: "Missing required fields: reviewId, replyText" },
        { status: 400 }
      );
    }

    const session = await auth();
    const sessionEmail = session?.user?.email || undefined;
    const sessionToken = (session as any)?.accessToken;

    if (!sessionEmail) {
      return NextResponse.json(
        { error: "Authentication required to publish review reply." },
        { status: 401 }
      );
    }

    const business = getStoredBusiness(sessionEmail);
    if (!business) {
      return NextResponse.json(
        { error: "No active Google Business Profile found for this account." },
        { status: 404 }
      );
    }

    const liveToken = await getValidAccessToken(sessionEmail, sessionToken);

    let acc = "";
    let loc = "";
    let rev = "";

    if (reviewGoogleId && reviewGoogleId.includes("/")) {
      const parts = reviewGoogleId.split("/");
      if (parts.length >= 6) {
        acc = parts[1];
        loc = parts[3];
        rev = parts[5];
      }
    }

    if ((!acc || !loc) && business?.googleAccountId && business?.googleLocationId) {
      acc = sanitizeId(business.googleAccountId, "accounts");
      loc = sanitizeId(business.googleLocationId, "locations");
      rev = sanitizeId(reviewGoogleId || reviewId, "reviews");
    }

    let publishedLiveToGoogle = false;

    // Call real Google Business Profile Reviews API if token is present
    if (liveToken && acc && loc && rev) {
      try {
        await replyToReview(liveToken, acc, loc, rev, replyText.trim());
        publishedLiveToGoogle = true;
      } catch (gbpErr: any) {
        console.error("[publish-reply] Live GBP API error:", gbpErr);
        const statusCode = gbpErr?.statusCode || 500;
        const errMsg = gbpErr?.getUserFriendlyMessage?.() || gbpErr?.message || "Failed to publish reply to Google Business Profile.";
        return NextResponse.json(
          { error: errMsg, statusCode, rawError: gbpErr?.rawError },
          { status: statusCode }
        );
      }
    }

    // Persist reply to store
    const updatedReview = replyToStoredReview(reviewId, replyText.trim(), effectiveEmail);

    // Record audit log
    if (business?.id) {
      try {
        await recordAuditLog(
          business.id,
          "reply_published",
          "review_reply",
          reviewId,
          {
            reviewId,
            replyText: replyText.trim(),
            status: "published",
            tone,
            publishedLiveToGoogle,
          }
        );
      } catch (auditErr) {
        console.warn("[publish-reply] Audit log notice:", auditErr);
      }
    }

    return NextResponse.json({
      success: true,
      isDemo: false,
      status: "published",
      publishedAt: new Date().toISOString(),
      updatedReview,
      publishedLiveToGoogle,
      message: publishedLiveToGoogle
        ? "Reply published live to Google Business Profile via Google API successfully."
        : "Reply saved and queued for Google Business Profile synchronization.",
    });
  } catch (error: any) {
    console.error("[publish-reply] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to publish reply to Google Business Profile." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const reviewId = searchParams.get("reviewId");
    const reviewGoogleId = searchParams.get("reviewGoogleId");

    if (!reviewId) {
      return NextResponse.json({ error: "reviewId is required" }, { status: 400 });
    }

    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const sessionToken = (session as any)?.accessToken;

    if (!userEmail) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const business = getStoredBusiness(userEmail);
    const liveToken = await getValidAccessToken(userEmail, sessionToken);

    if (liveToken && business?.googleAccountId && business?.googleLocationId) {
      const acc = sanitizeId(business.googleAccountId, "accounts");
      const loc = sanitizeId(business.googleLocationId, "locations");
      const rev = sanitizeId(reviewGoogleId || reviewId, "reviews");

      await deleteReviewReply(liveToken, acc, loc, rev);
    }

    deleteStoredReviewReply(reviewId, userEmail);

    return NextResponse.json({
      success: true,
      message: "Review reply deleted from Google Business Profile successfully.",
    });
  } catch (error: any) {
    console.error("[delete-reply] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to delete review reply." },
      { status: 500 }
    );
  }
}
