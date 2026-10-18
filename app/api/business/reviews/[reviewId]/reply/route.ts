import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getStoredBusiness,
  getValidAccessToken,
  replyToStoredReview,
  getStoreForUser,
} from "@/lib/business-store";
import { replyToReview, sanitizeId } from "@/lib/google-business";
import { recordAuditLog } from "@/lib/services/audit-service";

export const dynamic = "force-dynamic";

/**
 * POST /api/business/reviews/:reviewId/reply
 * Publishes a reply to a review on Google Business Profile using the official REST API:
 * PUT https://mybusiness.googleapis.com/v4/accounts/{accountId}/locations/{locationId}/reviews/{reviewId}/reply
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { reviewId: string } }
) {
  try {
    const session = await auth();
    const sessionEmail = session?.user?.email;
    const sessionToken = (session as any)?.accessToken;

    // Strict multi-tenant security: 401 if unauthenticated
    if (!sessionEmail) {
      return NextResponse.json(
        { error: "Authentication required. Please sign in with Google." },
        { status: 401 }
      );
    }

    const reviewId = params?.reviewId;
    if (!reviewId) {
      return NextResponse.json(
        { error: "Missing reviewId parameter." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const replyText = body?.replyText?.trim();
    const tone = body?.tone;

    if (!replyText) {
      return NextResponse.json(
        { error: "Missing required field: replyText cannot be empty." },
        { status: 400 }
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

    let publishedLiveToGoogle = false;

    // If Google IDs and token exist, publish live to Google Business Profile
    if (liveToken && business.googleAccountId && business.googleLocationId) {
      const accId = sanitizeId(business.googleAccountId, "accounts");
      const locId = sanitizeId(business.googleLocationId, "locations");
      const revId = sanitizeId(reviewId, "reviews");

      try {
        await replyToReview(liveToken, accId, locId, revId, replyText);
        publishedLiveToGoogle = true;
      } catch (gbpErr: any) {
        console.error("[POST /api/business/reviews/:reviewId/reply] Google API error:", gbpErr);
        const statusCode = gbpErr?.statusCode || 500;
        const errMsg =
          gbpErr?.getUserFriendlyMessage?.() ||
          gbpErr?.message ||
          "Google Business Profile API failed to publish reply.";

        return NextResponse.json(
          {
            error: errMsg,
            statusCode,
            rawError: gbpErr?.rawError || null,
            publishedLiveToGoogle: false,
          },
          { status: statusCode }
        );
      }
    }

    // Persist reply to store
    const updatedReview = replyToStoredReview(reviewId, replyText, sessionEmail);

    // Record audit log
    if (business.id) {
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
        console.warn("[reply] Audit log notice:", auditErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: publishedLiveToGoogle
        ? "Reply published live to Google Business Profile successfully."
        : "Reply saved successfully.",
      reviewId,
      replyText,
      publishedLiveToGoogle,
      review: updatedReview,
    });
  } catch (error: any) {
    console.error("[POST /api/business/reviews/:reviewId/reply] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to publish review reply." },
      { status: 500 }
    );
  }
}
