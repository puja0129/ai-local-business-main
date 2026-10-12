import { NextResponse } from "next/server";
import { auth, isGoogleOAuthConfigured } from "@/lib/auth";
import { checkWhatsAppHealth } from "@/lib/whatsapp/client";
import { checkOpenAIHealth } from "@/lib/ai/openai";
import { checkSupabaseHealth } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const isGoogleConfigured = isGoogleOAuthConfigured();
    const isSessionActive = !!session?.user?.email;

    // Run real live health checks in parallel
    const [whatsappResult, openaiResult, supabaseResult] = await Promise.all([
      checkWhatsAppHealth(),
      checkOpenAIHealth(),
      checkSupabaseHealth(),
    ]);

    return NextResponse.json({
      googleOAuth: {
        status: isGoogleConfigured ? "CONNECTED" : "NEEDS_CONFIGURATION",
        message: isGoogleConfigured
          ? "Google OAuth client ID & secret configured."
          : "Missing AUTH_GOOGLE_ID or AUTH_GOOGLE_SECRET.",
      },
      userSession: {
        status: isSessionActive ? "CONNECTED" : "NOT_CONNECTED",
        userEmail: session?.user?.email || null,
        userName: session?.user?.name || null,
        message: isSessionActive
          ? `Signed in as ${session?.user?.email}`
          : "No active Google user session.",
      },
      whatsapp: whatsappResult,
      openai: openaiResult,
      supabase: supabaseResult,
    });
  } catch (error: any) {
    console.error("[Integrations Status API] Error checking status:", error);
    return NextResponse.json(
      { error: "Failed to verify integration status" },
      { status: 500 }
    );
  }
}
