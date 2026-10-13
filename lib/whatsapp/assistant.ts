/**
 * Shared WhatsApp Concierge context for API and automation callers.
 */

import {
  processWhatsAppQuery,
  type WhatsAppAssistantInput,
} from "@/lib/ai/whatsapp-assistant";
import { getStoredBusiness } from "@/lib/business-store";

export const WHATSAPP_PHYSIO_SERVICES: WhatsAppAssistantInput["services"] = [
  { name: "Cervical & Back Pain Therapy", price: "₹500", duration: "45 mins", description: "Targeted spinal alignment, decompression therapy, and therapeutic pain relief exercises." },
  { name: "Knee & Joint Rehabilitation", price: "₹600", duration: "45 mins", description: "Comprehensive osteoarthritis mobilization, muscle strengthening, and gait improvement." },
  { name: "Frozen Shoulder Mobilization", price: "₹500", duration: "40 mins", description: "Capsular stretching, electrotherapy stimulation, and range-of-motion restoration." },
  { name: "Post-Surgical Rehabilitation", price: "₹800", duration: "60 mins", description: "Supervised orthopaedic rehab following ligament repair, fracture, or joint replacement." },
  { name: "Electrotherapy & Ultrasound Relief", price: "₹400", duration: "30 mins", description: "Advanced TENS, IFT, and therapeutic ultrasound for acute inflammation and spasms." },
  { name: "Ergonomic Posture Consultation", price: "₹300", duration: "30 mins", description: "Workstation ergonomics, posture correction routines, and spinal wellness screening." },
];

export const WHATSAPP_SALON_SERVICES = WHATSAPP_PHYSIO_SERVICES;

type AssistantRequest = Pick<
  WhatsAppAssistantInput,
  "customerName" | "incomingMessage" | "conversationHistory"
>;

export function createWhatsAppAssistantReply(input: AssistantRequest) {
  const business = getStoredBusiness();
  return processWhatsAppQuery({
    businessName: business.name || "Radha Krishna Marketing LTD",
    businessCategory: business.category || "Physiotherapy center",
    location: business.location || "Rajkot, Gujarat",
    phone: business.phone || "+91 98250 12345",
    openingHours: "Mon - Sat: 9:00 AM - 8:00 PM | Sun: 10:00 AM - 1:00 PM",
    services: WHATSAPP_PHYSIO_SERVICES,
    customerName: input.customerName,
    incomingMessage: input.incomingMessage,
    conversationHistory: input.conversationHistory,
  });
}
