import type { Metadata } from "next";
import { auth, isGoogleOAuthConfigured } from "@/lib/auth";
import { checkWhatsAppHealth } from "@/lib/whatsapp/client";
import { checkGeminiHealth } from "@/lib/ai";
import { checkSupabaseHealth } from "@/lib/supabase";
import { SettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await auth();
  const googleConfigured = isGoogleOAuthConfigured();

  // Run real health checks on server load
  const [whatsappHealth, geminiHealth, supabaseHealth] = await Promise.all([
    checkWhatsAppHealth(),
    checkGeminiHealth(),
    checkSupabaseHealth(),
  ]);

  return (
    <SettingsClient
      user={session?.user || null}
      isGoogleConfigured={googleConfigured}
      initialWhatsAppHealth={whatsappHealth}
      initialGeminiHealth={geminiHealth}
      initialOpenAIHealth={geminiHealth}
      initialSupabaseHealth={supabaseHealth}
    />
  );
}
