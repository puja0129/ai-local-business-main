/**
 * POST /api/automations/approvals/[id]/publish
 * Approves and publishes a drafted review reply to Google Business Profile.
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { approveAndPublishReviewReply } from "@/lib/services/automation-service";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    let editedReplyText: string | undefined;

    try {
      const body = await request.json();
      editedReplyText = body?.replyText;
    } catch {
      // Body may be empty
    }

    const result = await approveAndPublishReviewReply(
      params.id,
      editedReplyText,
      session?.accessToken
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("[api/automations/approvals/[id]/publish] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to publish approval." },
      { status: 500 }
    );
  }
}
