/**
 * POST /api/automations/[id]/run-now
 * Runs an automation immediately and records step-by-step execution.
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { executeAutomation } from "@/lib/services/automation-service";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    const accessToken = session?.accessToken;

    let customReviewId: string | undefined;
    try {
      const body = await request.json();
      customReviewId = body?.customReviewId;
    } catch {
      // Body may be empty
    }

    const runResult = await executeAutomation(params.id, {
      runType: "manual",
      customReviewId,
      accessToken,
    });

    return NextResponse.json({
      success: runResult.status !== "failed",
      run: runResult,
    });
  } catch (error) {
    console.error("[api/automations/[id]/run-now] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to execute automation." },
      { status: 500 }
    );
  }
}
