/**
 * POST /api/automations/[id]/toggle
 * Toggles automation status between active and paused.
 */

import { NextRequest, NextResponse } from "next/server";
import { toggleAutomationStatus } from "@/lib/services/automation-service";
import { DEMO_BUSINESS } from "@/lib/demo-data";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    let newStatus;
    try {
      const body = await request.json();
      newStatus = body?.status;
    } catch {
      // Body may be empty
    }

    const updated = await toggleAutomationStatus(
      params.id,
      newStatus,
      DEMO_BUSINESS.id
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Automation not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, automation: updated });
  } catch (error) {
    console.error("[api/automations/[id]/toggle] Error:", error);
    return NextResponse.json(
      { error: "Failed to toggle automation status." },
      { status: 500 }
    );
  }
}
