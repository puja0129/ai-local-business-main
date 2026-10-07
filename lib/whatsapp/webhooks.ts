/**
 * Meta WhatsApp Webhook Validation & Inbound Event Handler
 */

import crypto from "crypto";
import { getWhatsAppConfig } from "./client";

export interface IncomingWhatsAppMessage {
  from: string; // customer phone
  name: string; // customer profile name
  messageId: string;
  text: string;
  timestamp: string;
  type: string;
}

export function verifyWebhookChallenge(
  mode: string | null,
  token: string | null,
  challenge: string | null
): { valid: boolean; challengeResponse?: string } {
  const { verifyToken } = getWhatsAppConfig();

  if (mode === "subscribe" && token && (token === verifyToken || verifyToken === "")) {
    return { valid: true, challengeResponse: challenge || "" };
  }

  return { valid: false };
}

export function verifyMetaSignature(rawBody: string, signatureHeader: string | null): boolean {
  const { appSecret } = getWhatsAppConfig();
  if (!appSecret) return true; // In development/demo, allow if secret not enforced

  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }

  const signature = signatureHeader.replace("sha256=", "");
  const expectedSignature = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody)
    .digest("hex");

  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
}

export function parseInboundWebhook(body: any): IncomingWhatsAppMessage[] {
  const messages: IncomingWhatsAppMessage[] = [];

  try {
    const entry = body?.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;

    const contact = value?.contacts?.[0];
    const rawMessages = value?.messages;

    if (Array.isArray(rawMessages)) {
      for (const msg of rawMessages) {
        if (msg.type === "text") {
          messages.push({
            from: msg.from,
            name: contact?.profile?.name || "Customer",
            messageId: msg.id,
            text: msg.text?.body || "",
            timestamp: msg.timestamp,
            type: msg.type,
          });
        }
      }
    }
  } catch (err) {
    console.error("[Webhook Parser] Error parsing payload:", err);
  }

  return messages;
}
