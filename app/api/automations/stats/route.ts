/**
 * GET /api/automations/stats
 * Get high-level automation execution KPIs.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAutomationStats } from "@/lib/services/automation-service";
import { auth } from "@/lib/auth";
import { getStoredBusiness } from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    const stats = await getAutomationStats(business?.id || "default");
    return NextResponse.json({ success: true, stats });
  } catch (error) {
    console.error("[api/automations/stats] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch automation stats." },
      { status: 500 }
    );
  }
}
