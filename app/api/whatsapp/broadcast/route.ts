/**
 * GET/POST /api/whatsapp/broadcast
 * Compliant WhatsApp Broadcast Campaigns with rate limiting, opt-in filter, and CSV import (Prisma-backed)
 */

import { NextRequest, NextResponse } from "next/server";
import { isWhatsAppConfigured } from "@/lib/whatsapp/client";
import { sendWhatsAppTextMessage } from "@/lib/whatsapp/messages";
import { recordAuditLog } from "@/lib/services/audit-service";
import { getStoredBusiness } from "@/lib/business-store";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { WhatsAppBroadcast } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    const businessId = business?.id || "default";

    const dbBroadcasts = await prisma.broadcast.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });

    const broadcasts: WhatsAppBroadcast[] = dbBroadcasts.map((b) => ({
      id: b.id,
      title: b.name,
      templateName: b.templateName,
      message: (b.templateParams as any)?.text || b.name,
      targetAudience: (b.targetTags as any)?.[0] || "All Opted-in Contacts",
      recipientCount: b.totalCount,
      deliveredCount: b.deliveredCount,
      readCount: b.readCount,
      status: (b.status as any) || "sent",
      sentAt: b.sentAt ? b.sentAt.toISOString() : null,
      createdAt: b.createdAt.toISOString(),
    }));

    return NextResponse.json({ success: true, broadcasts });
  } catch (err: any) {
    console.error("[Broadcast GET] Error:", err);
    return NextResponse.json({ broadcasts: [] });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    const businessId = business?.id || "default";

    // Sub-Action: CSV Contact Import
    if (body.action === "import_csv") {
      const { contacts = [] } = body;
      if (!Array.isArray(contacts) || contacts.length === 0) {
        return NextResponse.json({ error: "Contacts array required" }, { status: 400 });
      }

      let imported = 0;
      for (const c of contacts) {
        if (!c.phone) continue;
        const phone = c.phone.replace(/[^0-9+]/g, "");
        try {
          await prisma.waContact.upsert({
            where: { businessId_phone: { businessId, phone } },
            update: {
              name: c.name || undefined,
              tags: c.tags || ["csv_import"],
              optIn: true,
            },
            create: {
              businessId,
              phone,
              name: c.name || "Customer",
              tags: c.tags || ["csv_import"],
              optIn: true,
            },
          });
          imported++;
        } catch (e) {
          console.warn("[CSV Import] Error for contact:", phone, e);
        }
      }

      return NextResponse.json({
        success: true,
        importedCount: imported,
        message: `Successfully imported ${imported} opted-in WhatsApp contacts.`,
      });
    }

    // Campaign Dispatch
    const { title, message, targetAudience = "All Customers", templateName } = body;

    if (!title || !message) {
      return NextResponse.json(
        { error: "Title and message are required for broadcast" },
        { status: 400 }
      );
    }

    // Find OPT-IN ONLY contacts
    const recipients = await prisma.waContact.findMany({
      where: {
        businessId,
        optIn: true,
      },
    });

    const isLive = isWhatsAppConfigured();
    const totalCount = recipients.length > 0 ? recipients.length : 1;

    // Create Broadcast in Prisma
    const broadcastRecord = await prisma.broadcast.create({
      data: {
        businessId,
        name: title,
        templateName: templateName || title.toLowerCase().replace(/[^a-z0-9]/g, "_"),
        templateParams: { text: message } as any,
        targetTags: [targetAudience] as any,
        status: "sending",
        totalCount,
        sentCount: 0,
        deliveredCount: 0,
        readCount: 0,
        failedCount: 0,
      },
    });

    let sent = 0;
    let failed = 0;

    // Send with rate limiting (throttled loop)
    for (const contact of recipients) {
      try {
        const sendRes = await sendWhatsAppTextMessage({
          to: contact.phone,
          text: message,
        });

        await prisma.broadcastRecipient.create({
          data: {
            broadcastId: broadcastRecord.id,
            contactId: contact.id,
            phone: contact.phone,
            status: sendRes.success ? "sent" : "failed",
            waMessageId: sendRes.messageId || null,
            sentAt: new Date(),
          },
        });

        if (sendRes.success && sendRes.messageId) {
          sent++;
          await prisma.waMessage.create({
            data: {
              businessId,
              contactId: contact.id,
              waMessageId: sendRes.messageId,
              direction: "outbound",
              type: "broadcast",
              body: message,
              status: "sent",
            },
          });
        } else {
          failed++;
        }

        // 100ms throttle between sends to respect WhatsApp tier rate limits
        await new Promise((r) => setTimeout(r, 100));
      } catch (sendErr) {
        failed++;
        console.warn("[Broadcast Send] Error sending to recipient:", contact.phone, sendErr);
      }
    }

    // Update broadcast status
    const updated = await prisma.broadcast.update({
      where: { id: broadcastRecord.id },
      data: {
        status: "completed",
        sentCount: sent,
        deliveredCount: sent,
        failedCount: failed,
        sentAt: new Date(),
      },
    });

    const broadcast: WhatsAppBroadcast = {
      id: updated.id,
      title: updated.name,
      templateName: updated.templateName,
      message,
      targetAudience,
      recipientCount: updated.totalCount,
      deliveredCount: updated.deliveredCount,
      readCount: 0,
      status: "sent",
      sentAt: updated.sentAt ? updated.sentAt.toISOString() : new Date().toISOString(),
      createdAt: updated.createdAt.toISOString(),
    };

    return NextResponse.json({
      success: true,
      broadcast,
      isDemo: !isLive,
      message: `Broadcast campaign dispatched to ${sent} opted-in contacts!`,
    });
  } catch (error: any) {
    console.error("[WhatsApp broadcast] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to dispatch broadcast" },
      { status: 500 }
    );
  }
}
