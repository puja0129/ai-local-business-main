import type { Metadata } from "next";
import { auth, isGoogleOAuthConfigured } from "@/lib/auth";
import { isWhatsAppConfigured } from "@/lib/whatsapp/client";
import { isOpenAIConfigured } from "@/lib/ai/openai";
import { isSupabaseConfigured } from "@/lib/supabase";
import { SettingsClient } from "./settings-client";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await auth();
  const googleConfigured = isGoogleOAuthConfigured();
  const whatsAppConfigured = isWhatsAppConfigured();
  const openAIConfigured = isOpenAIConfigured();
  const supabaseConfigured = isSupabaseConfigured();

  return (
    <SettingsClient
      user={session?.user || null}
      isGoogleConfigured={googleConfigured}
      isWhatsAppConfigured={whatsAppConfigured}
      isOpenAIConfigured={openAIConfigured}
      isSupabaseConfigured={supabaseConfigured}
    />
  );
}
