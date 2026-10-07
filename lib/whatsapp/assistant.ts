/**
 * Shared WhatsApp Concierge context for API and automation callers.
 */

import {
  processWhatsAppQuery,
  type WhatsAppAssistantInput,
} from "@/lib/ai/whatsapp-assistant";
import { DEMO_BUSINESS } from "@/lib/demo-data";

export const WHATSAPP_SALON_SERVICES: WhatsAppAssistantInput["services"] = [
  { name: "Haircut & Blowdry", price: "£45", duration: "45 mins", description: "Precision wash, cut, and blowdry finish." },
  { name: "Balayage & Hair Colouring", price: "£120", duration: "2 hours", description: "Sun-kissed highlights, root blend, and toner gloss." },
  { name: "Keratin Smoothing Treatment", price: "£150", duration: "2.5 hours", description: "Deep protein infusion eliminating frizz for up to 3 months." },
  { name: "Bridal Luxury Makeover", price: "£250", duration: "3 hours", description: "Flawless HD makeup, contouring, hairstyling, and draping." },
  { name: "Deep Nourishing Hair Spa", price: "£55", duration: "60 mins", description: "Therapeutic scalp massage, ozone steam, and keratin mask." },
];

type AssistantRequest = Pick<
  WhatsAppAssistantInput,
  "customerName" | "incomingMessage" | "conversationHistory"
>;

export function createWhatsAppAssistantReply(input: AssistantRequest) {
  return processWhatsAppQuery({
    businessName: DEMO_BUSINESS.name,
    businessCategory: DEMO_BUSINESS.category,
    location: DEMO_BUSINESS.location,
    phone: DEMO_BUSINESS.phone || "+44 20 7946 0958",
    openingHours: "Mon - Sat: 9:00 AM - 7:00 PM | Sun: 10:00 AM - 5:00 PM",
    services: WHATSAPP_SALON_SERVICES,
    customerName: input.customerName,
    incomingMessage: input.incomingMessage,
    conversationHistory: input.conversationHistory,
  });
}
