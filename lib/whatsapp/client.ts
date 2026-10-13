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
    verifyToken:
      process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN ||
      process.env.WHATSAPP_VERIFY_TOKEN ||
      "meta_verify_token_radha_krishna",
    appSecret: process.env.WHATSAPP_APP_SECRET || "",
  };
}

export interface WhatsAppHealthStatus {
  status: "CONNECTED" | "NEEDS_CONFIGURATION" | "PERMISSION_REQUIRED" | "ERROR";
  message: string;
  phoneNumberId?: string;
  displayPhoneNumber?: string;
  verifiedName?: string;
}

export async function checkWhatsAppHealth(): Promise<WhatsAppHealthStatus> {
  const { accessToken, phoneNumberId } = getWhatsAppConfig();

  if (!accessToken || !phoneNumberId) {
    const missing: string[] = [];
    if (!accessToken) missing.push("WHATSAPP_ACCESS_TOKEN");
    if (!phoneNumberId) missing.push("WHATSAPP_PHONE_NUMBER_ID");
    return {
      status: "NEEDS_CONFIGURATION",
      message: `Missing required credentials: ${missing.join(", ")}`,
    };
  }

  try {
    const url = `${META_GRAPH_URL}/${phoneNumberId}`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();

    if (!response.ok) {
      const err = data?.error;
      const errorCode = err?.code;
      const errorSubcode = err?.error_subcode;
      const errorMessage = err?.message || "Failed to authenticate with Meta Graph API.";

      // Check for permission issues vs token expiry
      if (
        errorCode === 200 ||
        errorCode === 10 ||
        errorMessage.toLowerCase().includes("permission")
      ) {
        return {
          status: "PERMISSION_REQUIRED",
          message: `Permission Required: ${errorMessage}`,
        };
      }

      if (errorCode === 190 || errorSubcode === 463) {
        return {
          status: "ERROR",
          message: `Token Expired or Invalid: ${errorMessage}`,
        };
      }

      return {
        status: "ERROR",
        message: `Meta API Error (${errorCode || response.status}): ${errorMessage}`,
      };
    }

    return {
      status: "CONNECTED",
      message: `Connected & Active: ${data.display_phone_number || phoneNumberId} (${data.verified_name || "Verified"})`,
      phoneNumberId: data.id,
      displayPhoneNumber: data.display_phone_number,
      verifiedName: data.verified_name,
    };
  } catch (error: any) {
    return {
      status: "ERROR",
      message: error?.message || "Failed to reach Meta WhatsApp API endpoint.",
    };
  }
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

