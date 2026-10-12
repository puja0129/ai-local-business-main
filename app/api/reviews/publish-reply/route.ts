/**
 * POST /api/reviews/publish-reply
 * Publishes an approved review reply.
 *
 * Real API Rule: Only marks 'published' if GBP API responds successfully.
 * Otherwise clearly marks 'demo_published' (Demo Mode).
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { replyToReview, GBPApiError, isGBPConfigured } from "@/lib/google-business";
import { recordAuditLog } from "@/lib/services/audit-service";
import { DEMO_BUSINESS } from "@/lib/demo-data";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { reviewId, reviewGoogleId, replyText, aiGeneratedText, tone, status = "approved" } = body;

    if (!reviewId || !replyText?.trim()) {
      return NextResponse.json(
        { error: "Missing required fields: reviewId, replyText" },
        { status: 400 }
      );
    }

    const isDemoMode = process.env.DEMO_MODE === "true";
    const gbpConfigured = isGBPConfigured();
    const session = await auth();
    const accessToken = session?.accessToken;

    let published = false;
    let isDemo = false;
    let message = "";

    if (!isDemoMode && gbpConfigured && accessToken && reviewGoogleId) {
      try {
        const parts = reviewGoogleId.split("/");
        if (parts.length >= 6) {
          const accountId = parts[1];
          const locationId = parts[3];
          const reviewGBPId = parts[5];

          await replyToReview(accessToken, accountId, locationId, reviewGBPId, replyText);
          published = true;
          isDemo = false;
          message = "Reply published to Google Business Profile successfully.";
        }
      } catch (apiError) {
        if (apiError instanceof GBPApiError && apiError.isAuthError()) {
          return NextResponse.json(
            { error: "Google authorization error. Please reconnect your Google account." },
            { status: 401 }
          );
        }
        return NextResponse.json(
          { error: `Google Business Profile API error: ${apiError instanceof Error ? apiError.message : "Failed to publish reply"}` },
          { status: 502 }
        );
      }
    }

    if (!published) {
      return NextResponse.json(
        { error: "Cannot publish review reply. Google Business Profile is not connected or session access token is missing." },
        { status: 400 }
      );
    }

    await recordAuditLog(
      DEMO_BUSINESS.id,
      "reply_published",
      "review_reply",
      reviewId,
      { reviewId, replyText, status: isDemo ? "demo_published" : "published", tone }
    );

    return NextResponse.json({
      success: true,
      isDemo,
      status: isDemo ? "demo_published" : "published",
      publishedAt: new Date().toISOString(),
      message,
    });
  } catch (error) {
    console.error("[publish-reply] Error:", error);
    return NextResponse.json(
      { error: "Failed to publish reply. Please try again." },
      { status: 500 }
    );
  }
}
