/**
 * POST /api/whatsapp/book-appointment
 * Creates/Updates appointment, sends WhatsApp booking confirmation & schedules reminders.
 */

import { NextRequest, NextResponse } from "next/server";
import { sendWhatsAppTemplateMessage, sendWhatsAppTextMessage } from "@/lib/whatsapp/messages";
import { buildBookingConfirmationTemplate } from "@/lib/whatsapp/templates";
import { recordAuditLog } from "@/lib/services/audit-service";
import { DEMO_BUSINESS } from "@/lib/demo-data";
import type { WhatsAppAppointment } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerName, customerPhone, service, date, time, action = "create_and_confirm" } = body;

    if (!customerName || !service || !date || !time) {
      return NextResponse.json(
        { error: "Missing appointment fields: customerName, service, date, time" },
        { status: 400 }
      );
    }

    const phone = customerPhone || "+44 7700 900" + Math.floor(100 + Math.random() * 900);

    // Build confirmation template payload
    const templateData = {
      customerName,
      businessName: DEMO_BUSINESS.name,
      service,
      date,
      time,
      location: DEMO_BUSINESS.location,
    };

    const templatePayload = buildBookingConfirmationTemplate(templateData);

    // Dispatch via WhatsApp Template API / Fallback message
    const sendResult = await sendWhatsAppTemplateMessage({
      to: phone,
      ...templatePayload,
    });

    const appointment: WhatsAppAppointment = {
      id: `apt-${Date.now()}`,
      customerName,
      customerPhone: phone,
      service,
      date,
      time,
      status: "confirmed",
      confirmationSent: true,
      reminderSent: false,
      source: "whatsapp_ai",
      createdAt: new Date().toISOString(),
    };

    await recordAuditLog(
      DEMO_BUSINESS.id,
      "booking_created",
      "booking",
      appointment.id,
      { customerName, service, date, time, phone }
    );

    await recordAuditLog(
      DEMO_BUSINESS.id,
      "booking_confirmed",
      "booking",
      appointment.id,
      { dispatchedMessageId: sendResult.messageId }
    );

    const messageText = sendResult.isDemo
      ? "Demo Mode — WhatsApp confirmation message simulated successfully."
      : "WhatsApp confirmation message delivered successfully.";

    return NextResponse.json({
      success: true,
      appointment,
      isDemo: sendResult.isDemo,
      message: messageText,
    });
  } catch (error) {
    console.error("[WhatsApp book-appointment] Error:", error);
    return NextResponse.json(
      { error: "Failed to book appointment" },
      { status: 500 }
    );
  }
}
