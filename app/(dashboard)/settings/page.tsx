import type { Metadata } from "next";
import { auth, isGoogleOAuthConfigured } from "@/lib/auth";
import { checkWhatsAppHealth } from "@/lib/whatsapp/client";
import { checkOpenAIHealth } from "@/lib/ai/openai";
import { checkSupabaseHealth } from "@/lib/supabase";
import { SettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await auth();
  const googleConfigured = isGoogleOAuthConfigured();

  // Run real health checks on server load
  const [whatsappHealth, openaiHealth, supabaseHealth] = await Promise.all([
    checkWhatsAppHealth(),
    checkOpenAIHealth(),
    checkSupabaseHealth(),
  ]);

  return (
    <SettingsClient
      user={session?.user || null}
      isGoogleConfigured={googleConfigured}
      initialWhatsAppHealth={whatsappHealth}
      initialOpenAIHealth={openaiHealth}
      initialSupabaseHealth={supabaseHealth}
    />
  );
}
