/**
 * POST /api/whatsapp/send-message
 * Dispatches messages via WhatsApp and handles AI concierge auto-replies.
 */

import { NextRequest, NextResponse } from "next/server";
import { sendWhatsAppTextMessage } from "@/lib/whatsapp/messages";
import { createWhatsAppAssistantReply } from "@/lib/whatsapp/assistant";
import { recordAuditLog } from "@/lib/services/audit-service";
import { DEMO_BUSINESS } from "@/lib/demo-data";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      message,
      customerName = "Customer",
      customerPhone = "+447700900123",
      conversationHistory = [],
      isManualReply = false,
    } = body;

    if (!message || !message.trim()) {
      return NextResponse.json({ error: "Message content is required" }, { status: 400 });
    }

    if (isManualReply) {
      // Business agent manual reply
      const sendResult = await sendWhatsAppTextMessage({
        to: customerPhone,
        text: message,
      });

      await recordAuditLog(
        "business-default",
        "whatsapp_message_sent",
        "whatsapp_message",
        sendResult.messageId,
        { recipient: customerPhone, mode: "manual", text: message }
      );

      return NextResponse.json({
        success: true,
        reply: message,
        isDemo: false,
        messageId: sendResult.messageId,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    }

    // AI Concierge auto-response
    const aiResult = await createWhatsAppAssistantReply({
      customerName,
      incomingMessage: message,
      conversationHistory,
    });

    const sendResult = await sendWhatsAppTextMessage({
      to: customerPhone,
      text: aiResult.reply,
    });

    await recordAuditLog(
      "business-default",
      "whatsapp_message_sent",
      "whatsapp_message",
      sendResult.messageId,
      {
        recipient: customerPhone,
        mode: "ai_bot",
        appointmentIntent: aiResult.appointmentIntent,
      }
    );

    return NextResponse.json({
      success: true,
      reply: aiResult.reply,
      appointmentIntent: aiResult.appointmentIntent,
      isDemo: false,
      messageId: sendResult.messageId,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
  } catch (error: any) {
    console.error("[WhatsApp send-message] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to process WhatsApp message" },
      { status: 500 }
    );
  }
}

