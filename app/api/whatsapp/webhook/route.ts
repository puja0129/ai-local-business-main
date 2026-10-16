/**
 * GET/POST /api/whatsapp/webhook
 * Meta WhatsApp Business Webhook Endpoint (Graph API v21.0)
 *
 * GET: Handles Meta challenge verification for webhook setup.
 * POST: Handles incoming messages, status updates, idempotency, and 24/7 AI Receptionist (Gemini).
 */

import { NextRequest, NextResponse } from "next/server";
import {
  verifyWebhookChallenge,
  verifyMetaSignature,
  parseInboundWebhook,
  isMessageAlreadyProcessed,
  markMessageProcessed,
} from "@/lib/whatsapp/webhooks";
import { sendWhatsAppTextMessage } from "@/lib/whatsapp/messages";
import { processWhatsAppQuery } from "@/lib/ai/whatsapp-assistant";
import { prisma } from "@/lib/prisma";
import { getStoredBusiness } from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const verification = verifyWebhookChallenge(mode, token, challenge);

  if (verification.valid && verification.challengeResponse) {
    return new NextResponse(verification.challengeResponse, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json({ error: "Verification token mismatch" }, { status: 403 });
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-hub-signature-256");

    // Verify webhook signature
    const isValid = verifyMetaSignature(rawBody, signature);
    if (!isValid) {
      console.warn("[WhatsApp Webhook] Signature verification failed.");
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const { messages: incomingMessages, statuses } = parseInboundWebhook(payload);

    // 1. Handle Status Updates (sent, delivered, read, failed)
    if (statuses.length > 0) {
      for (const st of statuses) {
        try {
          await prisma.waMessage.updateMany({
            where: { waMessageId: st.messageId },
            data: {
              status: st.status,
              ...(st.status === "delivered" ? { deliveredAt: new Date() } : {}),
              ...(st.status === "read" ? { readAt: new Date() } : {}),
            },
          });
        } catch (statusErr) {
          console.error("[WhatsApp Webhook] Error updating status in DB:", statusErr);
        }
      }
    }

    // Resolve business
    let business = await prisma.business.findFirst();
    if (!business) {
      const fallback = getStoredBusiness();
      business = fallback as any;
    }

    // 2. Handle Incoming Customer Messages
    for (const msg of incomingMessages) {
      // Idempotency: skip if already processed in cache or DB
      if (isMessageAlreadyProcessed(msg.messageId)) {
        continue;
      }
      markMessageProcessed(msg.messageId);

      const existingMsg = await prisma.waMessage.findUnique({
        where: { waMessageId: msg.messageId },
      });
      if (existingMsg) continue;

      const businessId = business?.id || "default";

      // Find or create WaContact
      let contact = await prisma.waContact.findUnique({
        where: {
          businessId_phone: {
            businessId,
            phone: msg.from,
          },
        },
      });

      if (!contact) {
        contact = await prisma.waContact.create({
          data: {
            businessId,
            phone: msg.from,
            name: msg.name || "Customer",
            optIn: true,
            lastMessageAt: new Date(),
            tags: [],
          },
        });
      } else {
        await prisma.waContact.update({
          where: { id: contact.id },
          data: {
            name: msg.name || contact.name,
            lastMessageAt: new Date(),
          },
        });
      }

      // Insert incoming WaMessage
      await prisma.waMessage.create({
        data: {
          businessId,
          contactId: contact.id,
          waMessageId: msg.messageId,
          direction: "inbound",
          type: msg.type || "text",
          body: msg.text,
          status: "read",
        },
      });

      // Check Human Handoff Keyword: "agent" or "human"
      const lowerText = (msg.text || "").toLowerCase().trim();
      const currentTags = Array.isArray(contact.tags) ? (contact.tags as string[]) : [];
      const isHandoffActive = currentTags.includes("human_agent_handoff");

      if (lowerText === "agent" || lowerText.includes("human agent") || lowerText === "speak with agent") {
        // Tag contact with human_agent_handoff
        if (!isHandoffActive) {
          await prisma.waContact.update({
            where: { id: contact.id },
            data: { tags: [...currentTags, "human_agent_handoff"] },
          });
        }

        const handoffReply = `Connecting you with an agent. 👨‍💼 An owner or team member will assist you directly shortly. (Reply "ai" to switch back to automated assistant).`;
        const res = await sendWhatsAppTextMessage(msg.from, handoffReply);
        if (res.success && res.messageId) {
          await prisma.waMessage.create({
            data: {
              businessId,
              contactId: contact.id,
              waMessageId: res.messageId,
              direction: "outbound",
              type: "text",
              body: handoffReply,
              status: "sent",
            },
          });
        }
        continue;
      }

      // Resume AI keyword: "ai"
      if (lowerText === "ai" || lowerText === "bot") {
        await prisma.waContact.update({
          where: { id: contact.id },
          data: { tags: currentTags.filter((t) => t !== "human_agent_handoff") },
        });

        const resumeReply = `Hello ${contact.name || "there"}! I'm back. How can I assist you with services, hours, or appointments today?`;
        const res = await sendWhatsAppTextMessage(msg.from, resumeReply);
        if (res.success && res.messageId) {
          await prisma.waMessage.create({
            data: {
              businessId,
              contactId: contact.id,
              waMessageId: res.messageId,
              direction: "outbound",
              type: "text",
              body: resumeReply,
              status: "sent",
            },
          });
        }
        continue;
      }

      // If human handoff is currently active, do not run automated AI bot
      if (isHandoffActive) {
        continue;
      }

      // Handle Cancel / Reschedule Requests
      if (lowerText.includes("cancel booking") || lowerText.includes("cancel appointment")) {
        const latestBooking = await prisma.booking.findFirst({
          where: { businessId, contactId: contact.id, status: { not: "cancelled" } },
          orderBy: { bookingDate: "desc" },
        });

        if (latestBooking) {
          await prisma.booking.update({
            where: { id: latestBooking.id },
            data: { status: "cancelled" },
          });
          const cancelMsg = `Your booking for *${latestBooking.serviceName}* has been successfully cancelled. Let us know if you would like to reschedule for another time!`;
          const res = await sendWhatsAppTextMessage(msg.from, cancelMsg);
          if (res.success && res.messageId) {
            await prisma.waMessage.create({
              data: {
                businessId,
                contactId: contact.id,
                waMessageId: res.messageId,
                direction: "outbound",
                type: "text",
                body: cancelMsg,
                status: "sent",
              },
            });
          }
          continue;
        }
      }

      // Fetch dynamic catalog services from DB
      const dbServices = await prisma.service.findMany({
        where: { businessId, isActive: true },
      });

      const catalogItems =
        dbServices.length > 0
          ? dbServices.map((s) => ({
              name: s.name,
              price: s.price,
              duration: `${s.durationMinutes} mins`,
              description: s.description || "",
            }))
          : [
              {
                name: "Digital Marketing Strategy Consultation",
                price: "₹1,500",
                duration: "45 mins",
                description: "Comprehensive local business audit and roadmap.",
              },
              {
                name: "Google Business Profile Optimization",
                price: "₹7,500",
                duration: "60 mins",
                description: "Complete listing optimization and category audit.",
              },
              {
                name: "Local SEO & 3-Pack Growth Setup",
                price: "₹12,000",
                duration: "90 mins",
                description: "Targeted keyword ranking and local citations.",
              },
            ];

      // 24/7 AI Receptionist (Gemini)
      const aiResponse = await processWhatsAppQuery({
        businessName: business?.name || "Radha Krishna Marketing",
        businessCategory: business?.category || "Digital Marketing Agency",
        location: business?.location || "Bodakdev, Ahmedabad",
        phone: business?.phone || "+91 98250 12345",
        openingHours: "Mon-Sat: 9:00 AM - 8:00 PM",
        services: catalogItems,
        customerName: msg.name,
        incomingMessage: msg.text,
      });

      let finalReply = aiResponse.reply;

      // Handle Appointment Intent: Check Availability (No Double Booking) & Create Booking
      if (aiResponse.appointmentIntent) {
        const { service, date, time } = aiResponse.appointmentIntent;
        const bookingDateObj = new Date(date);

        // Check if slot is already booked
        const existingSlot = await prisma.booking.findFirst({
          where: {
            businessId,
            bookingDate: bookingDateObj,
            startTime: time,
            status: { not: "cancelled" },
          },
        });

        if (existingSlot) {
          finalReply = `⚠️ That slot (*${time} on ${date}*) was just booked by another customer! Could we book you for *${
            time.includes("11") ? "03:00 PM" : "05:00 PM"
          }* instead?`;
        } else {
          // Create confirmed booking
          await prisma.booking.create({
            data: {
              businessId,
              contactId: contact.id,
              customerName: msg.name || "Customer",
              customerPhone: msg.from,
              serviceName: service,
              servicePrice: catalogItems.find((c) => c.name === service)?.price || "₹1,500",
              bookingDate: bookingDateObj,
              startTime: time,
              status: "confirmed",
              notes: "Booked via 24/7 AI WhatsApp Receptionist (Gemini)",
            },
          });
        }
      }

      // Send outbound response to customer
      const sendResult = await sendWhatsAppTextMessage(msg.from, finalReply);
      if (sendResult.success && sendResult.messageId) {
        await prisma.waMessage.create({
          data: {
            businessId,
            contactId: contact.id,
            waMessageId: sendResult.messageId,
            direction: "outbound",
            type: "text",
            body: finalReply,
            status: "sent",
          },
        });
      }
    }

    return NextResponse.json({ success: true, processed: incomingMessages.length }, { status: 200 });
  } catch (error: any) {
    console.error("[WhatsApp Webhook] Handler error:", error);
    return NextResponse.json({ error: error?.message || "Internal error" }, { status: 200 }); // Fast 200 for Meta
  }
}
