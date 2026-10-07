/**
 * GET /api/automations/stats
 * Get high-level automation execution KPIs.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAutomationStats } from "@/lib/services/automation-service";
import { DEMO_BUSINESS } from "@/lib/demo-data";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const stats = await getAutomationStats(DEMO_BUSINESS.id);
    return NextResponse.json({ success: true, stats });
  } catch (error) {
    console.error("[api/automations/stats] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch automation stats." },
      { status: 500 }
    );
  }
}
