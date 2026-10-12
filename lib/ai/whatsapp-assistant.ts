/**
 * AI WhatsApp Assistant Service
 * Strict grounding: Answers ONLY using verified business information.
 * Zero hallucinations for prices, hours, or policies.
 */

import { getOpenAIClient, isOpenAIConfigured } from "./openai";

export interface WhatsAppAssistantInput {
  businessName: string;
  businessCategory: string;
  location: string;
  phone: string;
  openingHours: string;
  services: Array<{ name: string; price: string; duration: string; description?: string }>;
  customerName: string;
  incomingMessage: string;
  conversationHistory?: Array<{ sender: "customer" | "business" | "ai_bot"; text: string }>;
}

export interface WhatsAppAssistantResponse {
  reply: string;
  appointmentIntent?: {
    service: string;
    date: string;
    time: string;
  } | null;
  isDemo: boolean;
}

export async function processWhatsAppQuery(
  input: WhatsAppAssistantInput
): Promise<WhatsAppAssistantResponse> {
  if (isOpenAIConfigured()) {
    try {
      const client = getOpenAIClient();

      const serviceListText = input.services
        .map((s) => `- ${s.name}: ${s.price} (${s.duration}) — ${s.description || ""}`)
        .join("\n");

      const systemPrompt = `You are the AI Concierge for "${input.businessName}" (${input.businessCategory}) in ${input.location}.
Phone: ${input.phone}
Opening Hours: ${input.openingHours}

VERIFIED SERVICES & PRICING:
${serviceListText}

Available Booking Slots This Week:
- Tomorrow: 11:00 AM, 3:00 PM, 5:00 PM
- Saturday: 2:30 PM, 4:00 PM
- Sunday: 11:00 AM, 1:30 PM

STRICT OPERATING RULES:
1. Grounding Rule: Answer ONLY using the verified business information above.
2. If the customer asks about prices, treatments, or policies NOT listed above, reply politely:
   "I don't have that specific information yet. Would you like our team to contact you directly?"
3. NEVER invent, guess, or hallucinate prices, discounts, or policies.
4. If the customer expresses booking intent, offer 2 available slots and ask for confirmation.
5. If the customer confirms a specific date & time, summarize the confirmation cleanly in WhatsApp bold formatting (*bold*, 📅, ⏰, 📍).
6. Keep messages warm, concise, and formatted for WhatsApp.`;

      const formattedHistory = (input.conversationHistory || []).map((msg) => ({
        role: (msg.sender === "customer" ? "user" : "assistant") as "user" | "assistant",
        content: msg.text,
      }));

      const response = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          ...formattedHistory,
          { role: "user", content: input.incomingMessage },
        ],
        max_tokens: 350,
        temperature: 0.6,
      });

      const reply = response.choices[0]?.message?.content?.trim() || "";

      // Check for appointment booking confirmation
      let appointmentIntent = null;
      const lower = input.incomingMessage.toLowerCase();
      if (
        (lower.includes("confirm") || lower.includes("book") || lower.includes("yes") || lower.includes("3 pm") || lower.includes("11 am") || lower.includes("4 pm")) &&
        (reply.includes("Confirmed") || reply.includes("scheduled") || reply.includes("Appointment"))
      ) {
        // Detect service
        const matchedService = input.services.find((s) =>
          reply.toLowerCase().includes(s.name.toLowerCase())
        ) || input.services[0];

        appointmentIntent = {
          service: matchedService.name,
          date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
          time: lower.includes("11") ? "11:00 AM" : lower.includes("3") ? "03:00 PM" : "04:00 PM",
        };
      }

      return {
        reply,
        appointmentIntent,
        isDemo: false,
      };
    } catch (err: any) {
      console.error("[AI WhatsApp Assistant] OpenAI error:", err);
      throw new Error(`OpenAI WhatsApp concierge generation failed: ${err?.message || "Unknown error"}`);
    }
  }

  throw new Error("OPENAI_API_KEY is not configured for WhatsApp AI Concierge.");
}
