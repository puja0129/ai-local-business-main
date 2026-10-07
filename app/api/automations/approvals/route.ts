/**
 * GET /api/automations/approvals
 * Lists all pending human review response drafts.
 */

import { NextRequest, NextResponse } from "next/server";
import { getPendingApprovals } from "@/lib/services/automation-service";
import { DEMO_BUSINESS } from "@/lib/demo-data";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const approvals = await getPendingApprovals(DEMO_BUSINESS.id);
    return NextResponse.json({ success: true, approvals });
  } catch (error) {
    console.error("[api/automations/approvals] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch pending approvals." },
      { status: 500 }
    );
  }
}
