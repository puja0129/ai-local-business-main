import type { Metadata } from "next";
import { WhatsAppClient } from "./whatsapp-client";

export const metadata: Metadata = {
  title: "WhatsApp Suite",
};

export default function WhatsAppPage() {
  return <WhatsAppClient />;
}
