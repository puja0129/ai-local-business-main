/**
 * POST /api/ai/video-concept
 * Generates short-form video reel storyboard concepts and scripts.
 */

import { NextRequest, NextResponse } from "next/server";
import { generateVideoConcept } from "@/lib/ai/video-concept";
import { recordAuditLog } from "@/lib/services/audit-service";
import { DEMO_BUSINESS } from "@/lib/demo-data";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      topic = "Hair Styling & Transformation",
      offer = "20% off your first visit",
      durationSeconds = 15,
      tone = "Engaging & Premium",
      businessName = DEMO_BUSINESS.name,
      businessCategory = DEMO_BUSINESS.category,
    } = body;

    const { concept, isDemo } = await generateVideoConcept({
      businessName,
      businessCategory,
      topic,
      offer,
      durationSeconds,
      tone,
    });

    await recordAuditLog(
      DEMO_BUSINESS.id,
      "post_generated",
      "video_concept",
      concept.id,
      { topic, offer, durationSeconds, tone, isDemo }
    );

    return NextResponse.json({
      success: true,
      concept,
      isDemo,
      message: isDemo
        ? "Demo Mode — Video Concept generated."
        : "Video storyboard & script generated via OpenAI.",
    });
  } catch (error) {
    console.error("[video-concept] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate video concept" },
      { status: 500 }
    );
  }
}
