import { NextRequest, NextResponse } from "next/server";
import { verifyCronOrSession } from "@/lib/cron-auth";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppTextMessage } from "@/lib/whatsapp/messages";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleBookingRemindersCron(request);
}

export async function POST(request: NextRequest) {
  return handleBookingRemindersCron(request);
}

async function handleBookingRemindersCron(request: NextRequest) {
  try {
    const authCheck = await verifyCronOrSession(request);
    if (!authCheck.authorized) {
      return NextResponse.json({ error: authCheck.reason }, { status: 401 });
    }

    const now = new Date();
    // 24h window: bookings between 12h and 36h from now
    const tomorrowStart = new Date(now.getTime() + 12 * 60 * 60 * 1000);
    const tomorrowEnd = new Date(now.getTime() + 36 * 60 * 60 * 1000);

    const pendingReminders = await prisma.booking.findMany({
      where: {
        status: "confirmed",
        reminderSent: false,
        bookingDate: {
          gte: tomorrowStart,
          lte: tomorrowEnd,
        },
      },
      include: { business: true },
    });

    const sentResults = [];

    for (const booking of pendingReminders) {
      const bizName = booking.business?.name || "Our Business";
      const reminderText = `⏰ *Appointment Reminder*:\n\nHi ${booking.customerName}! This is a friendly reminder of your appointment for *${booking.serviceName}* with *${bizName}* tomorrow at *${booking.startTime}*.\n\n📍 Address: ${booking.business?.location || booking.business?.address || "Our Office"}\n\nTo cancel or reschedule, simply reply to this message!`;

      const sendRes = await sendWhatsAppTextMessage({
        to: booking.customerPhone,
        text: reminderText,
      });

      await prisma.booking.update({
        where: { id: booking.id },
        data: { reminderSent: true },
      });

      if (sendRes.success && sendRes.messageId) {
        await prisma.waMessage.create({
          data: {
            businessId: booking.businessId,
            contactId: booking.contactId,
            waMessageId: sendRes.messageId,
            direction: "outbound",
            type: "text",
            body: reminderText,
            status: "sent",
          },
        });
      }

      // Log in ActivityLog
      await prisma.activityLog.create({
        data: {
          businessId: booking.businessId,
          action: "booking_reminder",
          entityType: "booking",
          entityId: booking.id,
          details: {
            customerName: booking.customerName,
            serviceName: booking.serviceName,
            startTime: booking.startTime,
            phone: booking.customerPhone,
          },
          status: "success",
        },
      });

      sentResults.push({
        bookingId: booking.id,
        customerName: booking.customerName,
        phone: booking.customerPhone,
      });
    }

    return NextResponse.json({
      success: true,
      remindersSent: sentResults.length,
      bookings: sentResults,
      timestamp: now.toISOString(),
    });
  } catch (err: any) {
    console.error("[Booking Reminders Cron Error]:", err);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
