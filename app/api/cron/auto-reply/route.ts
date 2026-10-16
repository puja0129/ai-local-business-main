import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getStoredBusiness,
  getStoreForUser,
  getValidAccessToken,
  replyToStoredReview,
  matchAndMarkGoogleReview,
} from "@/lib/business-store";
import { listReviews, replyToReview, sanitizeId } from "@/lib/google-business";
import { generateText, isGeminiConfigured } from "@/lib/ai";

import { verifyCronOrSession } from "@/lib/cron-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function generateAutoReplyText(
  businessName: string,
  businessPhone: string | null,
  reviewerName: string,
  rating: number,
  comment: string
): Promise<string> {
  const firstName = reviewerName ? reviewerName.trim().split(" ")[0] : "Customer";
  const phone = businessPhone || "our support phone";

  if (isGeminiConfigured()) {
    try {
      const systemPrompt = `You are the owner of "${businessName}". Write a genuine, human response to a Google review.
RULES:
1. Address them by their first name (${firstName}) and mention our business name (${businessName}).
2. Max 3 sentences (short, punchy, heartfelt).
3. If 4-5 stars: Warmly thank them for visiting and supporting us.
4. If 1-3 stars: Sincerely apologize for falling short and offer our direct contact number (${phone}) so we can resolve this personally.
5. No cliché copy-paste templates. Sound completely unique and natural.`;

      const userPrompt = `Reviewer: ${firstName}
Rating: ${rating} out of 5 stars
Comment: "${comment || "(Star rating only)"}"

Write the response now:`;

      const reply = await generateText(userPrompt, systemPrompt);
      if (reply && reply.trim().length > 5) return reply.trim();
    } catch (e: any) {
      console.warn("[Auto-Reply Cron] Gemini fallback:", e?.message);
    }
  }

  // Fallback high quality natural engine
  if (rating >= 4) {
    return `Hi ${firstName}, thank you so much for taking the time to review ${businessName}! Our entire team is thrilled to know you had such a great experience. We truly appreciate your trust and look forward to welcoming you back soon!`;
  } else {
    return `Dear ${firstName}, thank you for your feedback regarding your experience with ${businessName}. We sincerely apologize that we did not meet your expectations, as customer satisfaction is our highest priority. Please contact us directly at ${phone} so we can understand what happened and personally make this right for you.`;
  }
}

export async function GET(request: NextRequest) {
  return handleAutoReplyCron(request);
}

export async function POST(request: NextRequest) {
  return handleAutoReplyCron(request);
}

async function handleAutoReplyCron(request: NextRequest) {
  try {
    const authCheck = await verifyCronOrSession(request);
    if (!authCheck.authorized) {
      return NextResponse.json({ error: authCheck.reason }, { status: 401 });
    }

    const session = await auth().catch(() => null);
    const userEmail = session?.user?.email || undefined;
    const userStore = getStoreForUser(userEmail);
    const effectiveEmail = userEmail || userStore.userEmail;

    const biz = getStoredBusiness(effectiveEmail);
    if (!biz) {
      return NextResponse.json({
        status: "idle",
        message: "No active Google Business Profile found for auto-reply.",
        processedCount: 0,
      });
    }

    const autoReplyMode = biz.autoReplyMode || "approve";
    const token = await getValidAccessToken(effectiveEmail || "");

    // Check if Google Business Profile API is approved / token is present
    let gbpApiStatus: "active" | "waiting_for_approval" | "no_token" = "active";
    let apiErrorMessage = "";

    if (!token) {
      gbpApiStatus = "no_token";
    }

    const reviewsToProcess: Array<{
      id: string;
      reviewerName: string;
      rating: number;
      comment: string;
      googleReviewId?: string;
    }> = [];

    // Attempt to call official GBP API: GET https://mybusiness.googleapis.com/v4/{account}/{location}/reviews
    if (token && biz.googleAccountId && biz.googleLocationId) {
      try {
        const accountId = sanitizeId(biz.googleAccountId, "accounts");
        const locationId = sanitizeId(biz.googleLocationId, "locations");

        const gbpRes = await listReviews(token, accountId, locationId, 50);
        if (gbpRes.reviews) {
          for (const gr of gbpRes.reviews) {
            if (!gr.reviewReply) {
              reviewsToProcess.push({
                id: gr.name,
                reviewerName: gr.reviewer?.displayName || "Customer",
                rating: gr.starRating === "FIVE" ? 5 : gr.starRating === "FOUR" ? 4 : gr.starRating === "THREE" ? 3 : gr.starRating === "TWO" ? 2 : 1,
                comment: gr.comment || "",
                googleReviewId: gr.reviewId || gr.name,
              });
            }
          }
        }
      } catch (err: any) {
        // Handle Google API approval / quota / permission issues
        console.warn("[Auto-Reply Cron] GBP API call result:", err?.message);
        gbpApiStatus = "waiting_for_approval";
        apiErrorMessage = err?.message?.includes("quota")
          ? "GBP API quota limit reached"
          : "Waiting for Google API approval (Google Business Profile API access pending verification)";
      }
    } else {
      gbpApiStatus = "waiting_for_approval";
      apiErrorMessage = "Waiting for Google API approval (OAuth credentials / GBP verification pending)";
    }

    // Also check stored reviews for unreplied reviews
    const storedReviews = userStore.reviews[biz.id] || [];
    for (const sr of storedReviews) {
      if (!sr.isReplied && !reviewsToProcess.some((r) => r.id === sr.id || r.googleReviewId === sr.googleReviewId)) {
        reviewsToProcess.push({
          id: sr.id,
          reviewerName: sr.reviewerName,
          rating: sr.rating,
          comment: sr.comment,
          googleReviewId: sr.googleReviewId || undefined,
        });
      }
    }

    const results: Array<{
      reviewerName: string;
      rating: number;
      replyText: string;
      mode: string;
      postedOnGoogle: boolean;
      matchedRequest: boolean;
    }> = [];

    for (const r of reviewsToProcess.slice(0, 10)) {
      const replyText = await generateAutoReplyText(
        biz.name,
        biz.phone,
        r.reviewerName,
        r.rating,
        r.comment
      );

      let postedOnGoogle = false;

      if (autoReplyMode === "auto" && token && biz.googleAccountId && biz.googleLocationId && r.googleReviewId) {
        try {
          const accountId = sanitizeId(biz.googleAccountId, "accounts");
          const locationId = sanitizeId(biz.googleLocationId, "locations");
          await replyToReview(token, accountId, locationId, r.googleReviewId, replyText);
          postedOnGoogle = true;
        } catch (postErr) {
          console.warn("[Auto-Reply Cron] Could not auto-post reply to Google directly:", postErr);
        }
      }

      // Record reply in local store
      replyToStoredReview(r.id, replyText, effectiveEmail);

      // Match Google review against ReviewRequest table by customerName
      const matched = await matchAndMarkGoogleReview(
        {
          reviewerName: r.reviewerName,
          googleReviewId: r.googleReviewId,
        },
        effectiveEmail
      );

      results.push({
        reviewerName: r.reviewerName,
        rating: r.rating,
        replyText,
        mode: autoReplyMode,
        postedOnGoogle,
        matchedRequest: !!matched,
      });
    }

    // Persist to ActivityLog in Prisma
    try {
      await prisma.activityLog.create({
        data: {
          businessId: biz.id,
          action: "auto_reply",
          entityType: "review",
          details: {
            processedCount: results.length,
            mode: autoReplyMode,
            postedOnGoogle: results.filter((r) => r.postedOnGoogle).length,
          },
          status: "success",
        },
      });
    } catch (logErr) {
      console.warn("[Auto-Reply ActivityLog] Warning:", logErr);
    }

    return NextResponse.json({
      success: true,
      businessName: biz.name,
      mode: autoReplyMode,
      apiStatus: gbpApiStatus,
      statusLabel: gbpApiStatus === "waiting_for_approval" ? "Waiting for Google API approval" : "GBP API Connected",
      message:
        gbpApiStatus === "waiting_for_approval"
          ? "Waiting for Google API approval: Responses are drafted and ready for 1-click publishing."
          : `Processed ${results.length} reviews (${autoReplyMode === "auto" ? "Auto-posted" : "Drafted for approval"}).`,
      details: apiErrorMessage || null,
      processedCount: results.length,
      replies: results,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("[Auto-Reply Cron Error]:", error);
    return NextResponse.json(
      {
        success: false,
        apiStatus: "waiting_for_approval",
        statusLabel: "Waiting for Google API approval",
        error: error?.message || "Auto-reply processing error",
      },
      { status: 500 }
    );
  }
}
