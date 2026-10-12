/**
 * WhatsApp Outbound Messages Service
 */

import { sendMetaGraphRequest, getWhatsAppConfig, isWhatsAppConfigured } from "./client";

export interface SendTextMessageParams {
  to: string; // E.164 format e.g. +447700900123
  text: string;
  previewUrl?: boolean;
}

export interface SendTemplateMessageParams {
  to: string;
  templateName: string;
  languageCode?: string;
  components?: Array<{
    type: "header" | "body" | "button";
    parameters: Array<{
      type: "text" | "currency" | "date_time" | "image";
      text?: string;
    }>;
  }>;
}

export interface WhatsAppSendResult {
  success: boolean;
  messageId: string;
  isDemo: boolean;
  recipientPhone: string;
}

export async function sendWhatsAppTextMessage(
  params: SendTextMessageParams
): Promise<WhatsAppSendResult> {
  const cleanPhone = params.to.replace(/[^0-9]/g, "");

  if (isWhatsAppConfigured()) {
    try {
      const { phoneNumberId } = getWhatsAppConfig();
      const payload = {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: cleanPhone,
        type: "text",
        text: {
          preview_url: params.previewUrl ?? false,
          body: params.text,
        },
      };

      const response = await sendMetaGraphRequest<{
        messages: Array<{ id: string }>;
      }>(`${phoneNumberId}/messages`, "POST", payload);

      return {
        success: true,
        messageId: response.messages?.[0]?.id || `wamid_${Date.now()}`,
        isDemo: false,
        recipientPhone: params.to,
      };
    } catch (err: any) {
      console.error("[WhatsApp Message] Meta API error:", err);
      throw new Error(`WhatsApp message delivery failed: ${err?.message || "Unknown error"}`);
    }
  }

  throw new Error("WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID are not configured. Cannot send live WhatsApp message.");
}

export async function sendWhatsAppTemplateMessage(
  params: SendTemplateMessageParams
): Promise<WhatsAppSendResult> {
  const cleanPhone = params.to.replace(/[^0-9]/g, "");

  if (isWhatsAppConfigured()) {
    try {
      const { phoneNumberId } = getWhatsAppConfig();
      const payload = {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: params.templateName,
          language: { code: params.languageCode || "en_US" },
          components: params.components || [],
        },
      };

      const response = await sendMetaGraphRequest<{
        messages: Array<{ id: string }>;
      }>(`${phoneNumberId}/messages`, "POST", payload);

      return {
        success: true,
        messageId: response.messages?.[0]?.id || `wamid_tpl_${Date.now()}`,
        isDemo: false,
        recipientPhone: params.to,
      };
    } catch (err: any) {
      console.error("[WhatsApp Template] Meta API error:", err);
      throw new Error(`WhatsApp template delivery failed: ${err?.message || "Unknown error"}`);
    }
  }

  throw new Error("WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID are not configured. Cannot send live WhatsApp template message.");
}
