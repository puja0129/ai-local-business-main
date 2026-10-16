import { NextRequest, NextResponse } from "next/server";
import { verifyCronOrSession } from "@/lib/cron-auth";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppTextMessage } from "@/lib/whatsapp/messages";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleReviewRequestsCron(request);
}

export async function POST(request: NextRequest) {
  return handleReviewRequestsCron(request);
}

async function handleReviewRequestsCron(request: NextRequest) {
  try {
    const authCheck = await verifyCronOrSession(request);
    if (!authCheck.authorized) {
      return NextResponse.json({ error: authCheck.reason }, { status: 401 });
    }

    const now = new Date();
    // 2 hours ago
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

    // Find completed bookings where appointment finished or updated > 2 hours ago
    const completedBookings = await prisma.booking.findMany({
      where: {
        status: "completed",
        updatedAt: { lte: twoHoursAgo },
      },
      include: {
        business: true,
        contact: true,
      },
    });

    const dispatchedResults = [];

    for (const booking of completedBookings) {
      // Check if ReviewRequest already sent for this customer & business
      const existingReq = await prisma.reviewRequest.findFirst({
        where: {
          businessId: booking.businessId,
          phone: booking.customerPhone,
        },
      });

      if (existingReq) continue; // Already invited

      const biz = booking.business;
      const slug =
        biz?.name?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") ||
        "local-business";

      const appBaseUrl =
        process.env.APP_URL ||
        process.env.NEXTAUTH_URL ||
        "https://ai-local-business.vercel.app";
      const funnelUrl = `${appBaseUrl}/review/${slug}`;

      const reviewMessage = `🌟 *How was your visit?*\n\nHi ${booking.customerName}, thank you for choosing *${
        biz?.name || "our business"
      }* for your ${booking.serviceName}!\n\nWe hope you had a fantastic experience. Could you take 30 seconds to share your feedback with us?\n\n👉 ${funnelUrl}\n\nYour review helps our local team immensely. Thank you! 🙏`;

      const sendRes = await sendWhatsAppTextMessage({
        to: booking.customerPhone,
        text: reviewMessage,
      });

      // Save ReviewRequest
      const reqRecord = await prisma.reviewRequest.create({
        data: {
          businessId: booking.businessId,
          customerName: booking.customerName,
          phone: booking.customerPhone,
          source: "whatsapp",
          status: "opened",
        },
      });

      if (sendRes.success && sendRes.messageId) {
        await prisma.waMessage.create({
          data: {
            businessId: booking.businessId,
            contactId: booking.contactId,
            waMessageId: sendRes.messageId,
            direction: "outbound",
            type: "text",
            body: reviewMessage,
            status: "sent",
          },
        });
      }

      // ActivityLog
      await prisma.activityLog.create({
        data: {
          businessId: booking.businessId,
          action: "review_request",
          entityType: "review",
          entityId: reqRecord.id,
          details: {
            customerName: booking.customerName,
            customerPhone: booking.customerPhone,
            bookingId: booking.id,
            funnelUrl,
          },
          status: "success",
        },
      });

      dispatchedResults.push({
        bookingId: booking.id,
        customerName: booking.customerName,
        phone: booking.customerPhone,
        funnelUrl,
      });
    }

    return NextResponse.json({
      success: true,
      reviewRequestsSent: dispatchedResults.length,
      dispatched: dispatchedResults,
      timestamp: now.toISOString(),
    });
  } catch (err: any) {
    console.error("[Review Requests Cron Error]:", err);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
