/**
 * Meta WhatsApp Business Cloud API Client
 *
 * Environment variables:
 * - WHATSAPP_ACCESS_TOKEN
 * - WHATSAPP_PHONE_NUMBER_ID
 * - WHATSAPP_BUSINESS_ACCOUNT_ID
 * - WHATSAPP_VERIFY_TOKEN
 * - WHATSAPP_APP_SECRET
 *
 * All requests are server-side only. Tokens are never exposed to the frontend.
 */

const META_GRAPH_URL = "https://graph.facebook.com/v20.0";

export function isWhatsAppConfigured(): boolean {
  return !!(
    process.env.WHATSAPP_ACCESS_TOKEN &&
    process.env.WHATSAPP_PHONE_NUMBER_ID &&
    process.env.WHATSAPP_ACCESS_TOKEN.trim() !== "" &&
    process.env.WHATSAPP_PHONE_NUMBER_ID.trim() !== ""
  );
}

export function getWhatsAppConfig() {
  return {
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || "",
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || "",
    wabaId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || "",
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || "",
    appSecret: process.env.WHATSAPP_APP_SECRET || "",
  };
}

export async function sendMetaGraphRequest<T = unknown>(
  endpoint: string,
  method: "GET" | "POST" | "DELETE" = "GET",
  body?: unknown
): Promise<T> {
  const { accessToken } = getWhatsAppConfig();
  if (!accessToken) {
    throw new Error("WHATSAPP_ACCESS_TOKEN is missing");
  }

  const url = `${META_GRAPH_URL}/${endpoint}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Meta WhatsApp API Error [${response.status}]: ${errorText}`);
  }

  return response.json() as Promise<T>;
}
