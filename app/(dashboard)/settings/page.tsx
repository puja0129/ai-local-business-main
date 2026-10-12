import type { Metadata } from "next";
import { auth, isGoogleOAuthConfigured } from "@/lib/auth";
import { isWhatsAppConfigured } from "@/lib/whatsapp/client";
import { SettingsClient } from "./settings-client";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await auth();
  const googleConfigured = isGoogleOAuthConfigured();
  const whatsAppConfigured = isWhatsAppConfigured();

  return (
    <SettingsClient
      user={session?.user || null}
      isGoogleConfigured={googleConfigured}
      isWhatsAppConfigured={whatsAppConfigured}
    />
  );
}
