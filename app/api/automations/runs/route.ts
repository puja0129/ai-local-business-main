/**
 * GET /api/automations/runs
 * Fetch automation run history and forensic step logs.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAutomationRuns } from "@/lib/services/automation-service";
import { auth } from "@/lib/auth";
import { getStoredBusiness } from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    const { searchParams } = new URL(request.url);
    const automationId = searchParams.get("automationId") ?? undefined;

    const runs = await getAutomationRuns(business?.id || "default", automationId);

    return NextResponse.json({ success: true, runs });
  } catch (error) {
    console.error("[api/automations/runs] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch automation run history." },
      { status: 500 }
    );
  }
}
