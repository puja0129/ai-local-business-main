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

export interface IncomingWhatsAppStatus {
  messageId: string;
  status: "sent" | "delivered" | "read" | "failed";
  timestamp: string;
  recipientId: string;
  errors?: any[];
}

// In-memory LRU cache to prevent duplicate processing of retried webhook messages
const processedMessagesCache = new Map<string, number>();
const MAX_CACHE_SIZE = 1000;
const CACHE_TTL_MS = 1000 * 60 * 60; // 1 hour

export function isMessageAlreadyProcessed(messageId: string): boolean {
  if (!messageId) return false;
  const now = Date.now();
  const cachedAt = processedMessagesCache.get(messageId);
  if (cachedAt && now - cachedAt < CACHE_TTL_MS) {
    return true;
  }
  return false;
}

export function markMessageProcessed(messageId: string): void {
  if (!messageId) return;
  if (processedMessagesCache.size > MAX_CACHE_SIZE) {
    // Purge expired entries
    const now = Date.now();
    for (const [id, time] of processedMessagesCache.entries()) {
      if (now - time > CACHE_TTL_MS) {
        processedMessagesCache.delete(id);
      }
    }
  }
  processedMessagesCache.set(messageId, Date.now());
}

export function verifyWebhookChallenge(
  mode: string | null,
  token: string | null,
  challenge: string | null
): { valid: boolean; challengeResponse?: string } {
  const { verifyToken } = getWhatsAppConfig();

  if (!verifyToken || verifyToken.trim() === "") {
    return { valid: false };
  }

  if (mode === "subscribe" && token && token === verifyToken) {
    return { valid: true, challengeResponse: challenge || "" };
  }

  return { valid: false };
}

export function verifyMetaSignature(rawBody: string, signatureHeader: string | null): boolean {
  const { appSecret } = getWhatsAppConfig();
  if (!appSecret) return true; // In development, allow if secret not enforced

  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }

  try {
    const signature = signatureHeader.replace("sha256=", "");
    const expectedSignature = crypto
      .createHmac("sha256", appSecret)
      .update(rawBody)
      .digest("hex");

    return crypto.timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expectedSignature, "hex"));
  } catch (err) {
    console.error("[Webhook Signature] Error verifying signature:", err);
    return false;
  }
}

export function parseInboundWebhook(body: any): {
  messages: IncomingWhatsAppMessage[];
  statuses: IncomingWhatsAppStatus[];
} {
  const messages: IncomingWhatsAppMessage[] = [];
  const statuses: IncomingWhatsAppStatus[] = [];

  try {
    const entry = body?.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;

    const contact = value?.contacts?.[0];
    const rawMessages = value?.messages;
    const rawStatuses = value?.statuses;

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

    if (Array.isArray(rawStatuses)) {
      for (const st of rawStatuses) {
        statuses.push({
          messageId: st.id,
          status: st.status as "sent" | "delivered" | "read" | "failed",
          timestamp: st.timestamp,
          recipientId: st.recipient_id,
          errors: st.errors,
        });
      }
    }
  } catch (err) {
    console.error("[Webhook Parser] Error parsing payload:", err);
  }

  return { messages, statuses };
}

