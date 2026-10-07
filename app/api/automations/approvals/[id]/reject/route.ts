/**
 * POST /api/automations/approvals/[id]/reject
 * Rejects a drafted review reply.
 */

import { NextRequest, NextResponse } from "next/server";
import { rejectApproval } from "@/lib/services/automation-service";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const approval = await rejectApproval(params.id);
    return NextResponse.json({ success: true, approval });
  } catch (error) {
    console.error("[api/automations/approvals/[id]/reject] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to reject approval." },
      { status: 500 }
    );
  }
}
