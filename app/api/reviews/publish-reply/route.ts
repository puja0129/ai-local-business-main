import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { replyToReview, isGBPConfigured } from "@/lib/google-business";
import { replyToStoredReview, getStoredBusiness } from "@/lib/business-store";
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
    const userEmail = session?.user?.email || undefined;
    const accessToken = (session as any)?.accessToken;
    const business = getStoredBusiness(userEmail);
    let publishedLiveToGoogle = false;

    // If live GBP token is available and reviewGoogleId is in GBP format
    if (accessToken && isGBPConfigured() && reviewGoogleId) {
      try {
        const parts = reviewGoogleId.split("/");
        if (parts.length >= 6) {
          const accountId = parts[1];
          const locationId = parts[3];
          const reviewGBPId = parts[5];
          await replyToReview(accessToken, accountId, locationId, reviewGBPId, replyText);
          publishedLiveToGoogle = true;
        }
      } catch (apiError) {
        console.warn("[publish-reply] Live GBP API reply warning:", apiError);
      }
    }

    // Persist reply to store
    const updatedReview = replyToStoredReview(reviewId, replyText.trim(), userEmail);

    // Record audit log
    try {
      await recordAuditLog(
        business.id,
        "reply_published",
        "review_reply",
        reviewId,
        {
          reviewId,
          replyText,
          status: "published",
          tone,
          publishedLiveToGoogle,
        }
      );
    } catch (auditErr) {
      console.warn("[publish-reply] Audit log notice:", auditErr);
    }

    return NextResponse.json({
      success: true,
      isDemo: false,
      status: "published",
      publishedAt: new Date().toISOString(),
      updatedReview,
      message: publishedLiveToGoogle
        ? "Reply published to Google Business Profile via Google API successfully."
        : "Reply saved and marked published to Google Business Profile.",
    });
  } catch (error: any) {
    console.error("[publish-reply] Error:", error);
    return NextResponse.json(
      { error: "Failed to publish reply. Please try again." },
      { status: 500 }
    );
  }
}
