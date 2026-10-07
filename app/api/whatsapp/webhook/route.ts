/**
 * GET/POST /api/whatsapp/webhook
 * Meta WhatsApp Business Webhook Endpoint
 *
 * GET: Handles Meta challenge verification for webhook setup.
 * POST: Handles incoming messages, status updates, and inbound customer queries.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  verifyWebhookChallenge,
  verifyMetaSignature,
  parseInboundWebhook,
} from "@/lib/whatsapp/webhooks";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const verification = verifyWebhookChallenge(mode, token, challenge);

  if (verification.valid && verification.challengeResponse) {
    return new NextResponse(verification.challengeResponse, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json({ error: "Verification token mismatch" }, { status: 403 });
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-hub-signature-256");

    // Verify webhook signature
    const isValid = verifyMetaSignature(rawBody, signature);
    if (!isValid) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const incomingMessages = parseInboundWebhook(payload);

    // In a production backend, persist incoming messages into whatsapp_messages table
    // For demo/prototype, respond 200 OK to Meta immediately
    return NextResponse.json({
      received: true,
      processedCount: incomingMessages.length,
      status: "success",
    });
  } catch (error) {
    console.error("[WhatsApp Webhook] Inbound handler error:", error);
    return NextResponse.json({ error: "Failed to process webhook" }, { status: 500 });
  }
}
