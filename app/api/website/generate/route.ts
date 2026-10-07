/**
 * POST /api/website/generate
 * Generates structured JSON website content & natural SEO metadata.
 */

import { NextRequest, NextResponse } from "next/server";
import { generateWebsiteContent } from "@/lib/ai/website-generator";
import { recordAuditLog } from "@/lib/services/audit-service";
import { DEMO_BUSINESS } from "@/lib/demo-data";
import type { WebsiteGenerationInput } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body: WebsiteGenerationInput = await request.json();

    if (!body.businessName || !body.category) {
      return NextResponse.json(
        { error: "Missing required fields: businessName, category" },
        { status: 400 }
      );
    }

    const { content, isDemo } = await generateWebsiteContent(body);
    const id = `website-${Date.now()}`;

    await recordAuditLog(
      DEMO_BUSINESS.id,
      "website_generated",
      "website",
      id,
      { businessName: body.businessName, category: body.category, isDemo }
    );

    return NextResponse.json({
      id,
      content,
      input: body,
      isDemo,
      message: isDemo
        ? "Demo Mode — AI Website generated."
        : "AI Website generated successfully via OpenAI.",
    });
  } catch (error) {
    console.error("[website/generate] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate website. Please try again." },
      { status: 500 }
    );
  }
}
