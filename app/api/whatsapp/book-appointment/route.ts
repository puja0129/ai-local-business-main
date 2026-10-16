/**
 * GET/POST /api/whatsapp/book-appointment
 * CRUD for Bookings and WhatsApp Confirmation dispatch (Prisma-backed)
 */

import { NextRequest, NextResponse } from "next/server";
import { sendWhatsAppTemplateMessage, sendWhatsAppTextMessage } from "@/lib/whatsapp/messages";
import { buildBookingConfirmationTemplate } from "@/lib/whatsapp/templates";
import { recordAuditLog } from "@/lib/services/audit-service";
import { getStoredBusiness } from "@/lib/business-store";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { WhatsAppAppointment } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    const businessId = business?.id || "default";

    const dbBookings = await prisma.booking.findMany({
      where: { businessId },
      orderBy: { bookingDate: "desc" },
      include: { contact: true },
    });

    const appointments: WhatsAppAppointment[] = dbBookings.map((b) => ({
      id: b.id,
      customerName: b.customerName,
      customerPhone: b.customerPhone,
      service: b.serviceName,
      date: new Date(b.bookingDate).toISOString().split("T")[0],
      time: b.startTime,
      status: (b.status as any) || "confirmed",
      confirmationSent: true,
      reminderSent: b.reminderSent,
      source: "whatsapp_ai",
      createdAt: b.createdAt.toISOString(),
    }));

    return NextResponse.json({ success: true, appointments });
  } catch (err: any) {
    console.error("[Bookings GET] Error:", err);
    return NextResponse.json({ success: true, appointments: [] });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      id,
      customerName,
      customerPhone,
      service,
      date,
      time,
      status = "confirmed",
      action = "create_and_confirm",
    } = body;

    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    const businessId = business?.id || "default";

    // Action: Update status (e.g. completed, cancelled, confirmed)
    if (action === "update_status" && id) {
      const updated = await prisma.booking.update({
        where: { id },
        data: { status },
      });
      return NextResponse.json({ success: true, booking: updated });
    }

    if (!customerName || !customerPhone || !service || !date || !time) {
      return NextResponse.json(
        { error: "Missing appointment fields: customerName, customerPhone, service, date, time" },
        { status: 400 }
      );
    }

    const phone = customerPhone.trim();
    const bookingDateObj = new Date(date);

    // Find or create WaContact
    let contact = await prisma.waContact.findUnique({
      where: {
        businessId_phone: {
          businessId,
          phone,
        },
      },
    });

    if (!contact) {
      contact = await prisma.waContact.create({
        data: {
          businessId,
          phone,
          name: customerName,
          optIn: true,
        },
      });
    }

    // Insert or update in DB
    const dbBooking = await prisma.booking.create({
      data: {
        businessId,
        contactId: contact.id,
        customerName,
        customerPhone: phone,
        serviceName: service,
        bookingDate: bookingDateObj,
        startTime: time,
        status,
        notes: "Created via dashboard / WhatsApp booking system",
      },
    });

    // Send WhatsApp confirmation (template or free-form text inside 24h window)
    const templateData = {
      customerName,
      businessName: business?.name || "Our Business",
      service,
      date,
      time,
      location: business?.location || "",
    };

    const templatePayload = buildBookingConfirmationTemplate(templateData);

    const sendResult = await sendWhatsAppTemplateMessage({
      to: phone,
      ...templatePayload,
    });

    // Also record outbound confirmation message
    if (sendResult.messageId) {
      await prisma.waMessage.create({
        data: {
          businessId,
          contactId: contact.id,
          waMessageId: sendResult.messageId,
          direction: "outbound",
          type: "template",
          body: `Appointment Confirmed: ${service} on ${date} at ${time}`,
          status: "sent",
        },
      });
    }

    const appointment: WhatsAppAppointment = {
      id: dbBooking.id,
      customerName,
      customerPhone: phone,
      service,
      date,
      time,
      status: dbBooking.status as any,
      confirmationSent: true,
      reminderSent: dbBooking.reminderSent,
      source: "whatsapp_ai",
      createdAt: dbBooking.createdAt.toISOString(),
    };

    return NextResponse.json({
      success: true,
      appointment,
      message: `WhatsApp confirmation message dispatched successfully to ${phone}!`,
    });
  } catch (error: any) {
    console.error("[WhatsApp book-appointment] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to book appointment" },
      { status: 500 }
    );
  }
}
