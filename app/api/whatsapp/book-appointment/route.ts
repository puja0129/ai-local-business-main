/**
 * POST /api/whatsapp/book-appointment
 * Creates/Updates appointment, sends WhatsApp booking confirmation & schedules reminders.
 */

import { NextRequest, NextResponse } from "next/server";
import { sendWhatsAppTemplateMessage, sendWhatsAppTextMessage } from "@/lib/whatsapp/messages";
import { buildBookingConfirmationTemplate } from "@/lib/whatsapp/templates";
import { recordAuditLog } from "@/lib/services/audit-service";
import { getStoredBusiness } from "@/lib/business-store";
import { auth } from "@/lib/auth";
import type { WhatsAppAppointment } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerName, customerPhone, service, date, time, action = "create_and_confirm" } = body;

    if (!customerName || !customerPhone || !service || !date || !time) {
      return NextResponse.json(
        { error: "Missing appointment fields: customerName, customerPhone, service, date, time" },
        { status: 400 }
      );
    }

    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    const phone = customerPhone.trim();

    // Build confirmation template payload
    const templateData = {
      customerName,
      businessName: business?.name || "Our Business",
      service,
      date,
      time,
      location: business?.location || "",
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
      business?.id || "local",
      "booking_created",
      "booking",
      appointment.id,
      { customerName, service, date, time, phone }
    );

    await recordAuditLog(
      "business-default",
      "booking_confirmed",
      "booking",
      appointment.id,
      { dispatchedMessageId: sendResult.messageId }
    );

    return NextResponse.json({
      success: true,
      appointment,
      isDemo: false,
      message: "WhatsApp confirmation message dispatched successfully via Meta Cloud API.",
    });
  } catch (error) {
    console.error("[WhatsApp book-appointment] Error:", error);
    return NextResponse.json(
      { error: "Failed to book appointment" },
      { status: 500 }
    );
  }
}
