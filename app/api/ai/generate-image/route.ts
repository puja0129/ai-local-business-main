/**
 * POST /api/ai/generate-image
 * Generates promotional commercial imagery using DALL-E or demo fallback.
 */

import { NextRequest, NextResponse } from "next/server";
import { generateAIImage } from "@/lib/ai/image-assistant";
import { recordAuditLog } from "@/lib/services/audit-service";
import { DEMO_BUSINESS } from "@/lib/demo-data";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      prompt,
      topic = prompt,
      style = "Professional",
      purpose = "Google Business",
      businessName = DEMO_BUSINESS.name,
      businessCategory = DEMO_BUSINESS.category,
    } = body;

    if (!prompt && !topic) {
      return NextResponse.json(
        { error: "Missing required prompt or topic" },
        { status: 400 }
      );
    }

    const result = await generateAIImage({
      businessName,
      businessCategory,
      topic: topic || prompt,
      style,
      purpose,
    });

    await recordAuditLog(
      DEMO_BUSINESS.id,
      "media_uploaded",
      "image",
      null,
      { topic, style, purpose, isDemo: result.isDemo, model: result.model }
    );

    return NextResponse.json({
      imageUrl: result.imageUrl,
      title: result.title,
      promptUsed: result.promptUsed,
      isDemo: result.isDemo,
      model: result.model,
      message: result.isDemo
        ? "AI Image Generation — Demo Preview (Simulated)"
        : "AI Image generated successfully via DALL-E 3.",
    });
  } catch (error) {
    console.error("[generate-image] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate image" },
      { status: 500 }
    );
  }
}
