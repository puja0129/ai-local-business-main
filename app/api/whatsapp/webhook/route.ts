/**
 * GET/POST /api/whatsapp/webhook
 * Meta WhatsApp Business Webhook Endpoint
 *
 * GET: Handles Meta challenge verification for webhook setup.
 * POST: Handles incoming messages, status updates, and inbound customer queries.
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
import { isOpenAIConfigured } from "@/lib/ai/openai";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { WHATSAPP_SALON_SERVICES } from "@/lib/whatsapp/assistant";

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

    // Verify webhook signature (if WHATSAPP_APP_SECRET is set)
    const isValid = verifyMetaSignature(rawBody, signature);
    if (!isValid) {
      console.warn("[WhatsApp Webhook] Signature verification failed.");
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const { messages: incomingMessages, statuses } = parseInboundWebhook(payload);

    // 1. Handle Status Updates (sent, delivered, read, failed)
    if (statuses.length > 0 && isSupabaseConfigured() && supabase) {
      for (const st of statuses) {
        try {
          await supabase
            .from("whatsapp_messages")
            .update({ status: st.status })
            .eq("whatsapp_message_id", st.messageId);
        } catch (statusErr) {
          console.error("[WhatsApp Webhook] Error updating message status:", statusErr);
        }
      }
    }

    // 2. Handle Incoming Customer Messages
    let processedCount = 0;
    for (const msg of incomingMessages) {
      // Deduplicate retried webhooks
      if (isMessageAlreadyProcessed(msg.messageId)) {
        console.log(`[WhatsApp Webhook] Duplicate message skipped: ${msg.messageId}`);
        continue;
      }
      markMessageProcessed(msg.messageId);
      processedCount++;

      let conversationId: string | null = null;
      let businessId: string | null = null;

      // Persist in Supabase if configured
      if (isSupabaseConfigured() && supabase) {
        try {
          // Resolve business
          const { data: bData } = await supabase
            .from("businesses")
            .select("id, name, location, phone, category")
            .limit(1)
            .maybeSingle();

          businessId = bData?.id || null;

          if (businessId) {
            // Find or create conversation
            const { data: existingConv } = await supabase
              .from("whatsapp_conversations")
              .select("id")
              .eq("customer_phone", msg.from)
              .maybeSingle();

            if (existingConv) {
              conversationId = existingConv.id;
              await supabase
                .from("whatsapp_conversations")
                .update({
                  last_message: msg.text,
                  last_message_at: new Date().toISOString(),
                  customer_name: msg.name,
                })
                .eq("id", conversationId);
            } else {
              const { data: newConv } = await supabase
                .from("whatsapp_conversations")
                .insert([
                  {
                    business_id: businessId,
                    customer_name: msg.name,
                    customer_phone: msg.from,
                    last_message: msg.text,
                    status: "open",
                  },
                ])
                .select("id")
                .single();
              conversationId = newConv?.id || null;
            }

            // Insert customer message record
            if (conversationId) {
              await supabase.from("whatsapp_messages").insert([
                {
                  conversation_id: conversationId,
                  business_id: businessId,
                  sender_type: "customer",
                  message_type: "text",
                  content: msg.text,
                  status: "read",
                  whatsapp_message_id: msg.messageId,
                },
              ]);
            }
          }
        } catch (dbErr) {
          console.error("[WhatsApp Webhook] Supabase persistence error:", dbErr);
        }
      }

      // 3. AI-Powered Auto-Reply (if OpenAI is configured)
      if (isOpenAIConfigured()) {
        try {
          const aiResponse = await processWhatsAppQuery({
            businessName: "Business",
            businessCategory: "Local Services",
            location: "Local Area",
            phone: msg.from,
            openingHours: "Mon - Sat: 9:00 AM - 7:00 PM",
            services: WHATSAPP_SALON_SERVICES,
            customerName: msg.name,
            incomingMessage: msg.text,
          });

          if (aiResponse.reply) {
            const sendRes = await sendWhatsAppTextMessage({
              to: msg.from,
              text: aiResponse.reply,
            });

            // Persist AI reply into Supabase
            if (conversationId && businessId && isSupabaseConfigured() && supabase) {
              await supabase.from("whatsapp_messages").insert([
                {
                  conversation_id: conversationId,
                  business_id: businessId,
                  sender_type: "ai_bot",
                  message_type: "text",
                  content: aiResponse.reply,
                  status: "sent",
                  whatsapp_message_id: sendRes.messageId,
                },
              ]);

              // If appointment intent was confirmed, save to bookings
              if (aiResponse.appointmentIntent) {
                await supabase.from("bookings").insert([
                  {
                    business_id: businessId,
                    customer_name: msg.name,
                    customer_phone: msg.from,
                    booking_date: aiResponse.appointmentIntent.date,
                    booking_time: aiResponse.appointmentIntent.time,
                    status: "confirmed",
                    source: "whatsapp_ai",
                    confirmation_sent: true,
                  },
                ]);
              }
            }
          }
        } catch (aiErr) {
          console.error("[WhatsApp Webhook] AI auto-reply error:", aiErr);
        }
      }
    }

    return NextResponse.json({
      received: true,
      processedCount,
      status: "success",
    });
  } catch (error) {
    console.error("[WhatsApp Webhook] Inbound handler error:", error);
    return NextResponse.json({ error: "Failed to process webhook" }, { status: 500 });
  }
}

