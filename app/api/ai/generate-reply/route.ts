/**
 * POST /api/ai/generate-reply
 * Generates an AI reply for a Google Business Profile review with tone and language selection.
 */

import { NextRequest, NextResponse } from "next/server";
import { generateReviewReply } from "@/lib/ai/review-reply";
import { recordAuditLog } from "@/lib/services/audit-service";
import { DEMO_BUSINESS } from "@/lib/demo-data";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      businessName = DEMO_BUSINESS.name,
      businessCategory = DEMO_BUSINESS.category,
      reviewerName,
      reviewText = "",
      rating,
      tone = "professional",
      language = "English",
      reviewId,
    } = body;

    if (!reviewerName || rating === undefined) {
      return NextResponse.json(
        { error: "Missing required fields: reviewerName, rating" },
        { status: 400 }
      );
    }

    const { reply, isDemo, model } = await generateReviewReply({
      businessName,
      businessCategory,
      reviewerName,
      reviewText,
      rating,
      tone,
      language,
    });

    await recordAuditLog(
      DEMO_BUSINESS.id,
      "ai_reply_generated",
      "review",
      reviewId || null,
      { reviewerName, rating, tone, language, isDemo, model }
    );

    return NextResponse.json({
      reply,
      isDemo,
      model,
      tone,
      language,
      message: isDemo
        ? "Demo Mode — AI response simulated."
        : "AI response generated successfully via Google Gemini.",
    });
  } catch (error) {
    console.error("[generate-reply] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate AI reply. Please try again." },
      { status: 500 }
    );
  }
}
