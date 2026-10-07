/**
 * POST /api/ai/analyze-competitors
 * Analyzes competitor benchmarks and provides prioritized actionable recommendations.
 */

import { NextRequest, NextResponse } from "next/server";
import { analyzeCompetitors } from "@/lib/ai/competitor-analysis";
import { recordAuditLog } from "@/lib/services/audit-service";
import { DEMO_BUSINESS, DEMO_COMPETITORS } from "@/lib/demo-data";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { business = DEMO_BUSINESS, competitors = DEMO_COMPETITORS } = body;

    const { analysis, isDemo } = await analyzeCompetitors(business, competitors);

    await recordAuditLog(
      business.id || DEMO_BUSINESS.id,
      "competitor_analyzed",
      "competitor_analysis",
      null,
      { competitorCount: competitors.length, isDemo }
    );

    return NextResponse.json({
      success: true,
      analysis,
      isDemo,
      message: isDemo
        ? "Demo Mode — Competitor analysis generated."
        : "AI Competitor benchmark generated via OpenAI.",
    });
  } catch (error) {
    console.error("[analyze-competitors] Error:", error);
    return NextResponse.json(
      { error: "Failed to analyze competitors" },
      { status: 500 }
    );
  }
}
