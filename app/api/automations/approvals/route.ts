/**
 * GET /api/automations/approvals
 * Lists all pending human review response drafts.
 */

import { NextRequest, NextResponse } from "next/server";
import { getPendingApprovals } from "@/lib/services/automation-service";
import { auth } from "@/lib/auth";
import { getStoredBusiness } from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    const approvals = await getPendingApprovals(business?.id || "default");
    return NextResponse.json({ success: true, approvals });
  } catch (error) {
    console.error("[api/automations/approvals] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch pending approvals." },
      { status: 500 }
    );
  }
}
