import type { Metadata } from "next";
import { auth, isGoogleOAuthConfigured } from "@/lib/auth";
import { checkWhatsAppHealth } from "@/lib/whatsapp/client";
import { checkGeminiHealth } from "@/lib/ai";
import { checkPlacesHealth } from "@/lib/google-places";
import { checkCloudinaryHealth } from "@/lib/cloudinary";
import { isDatabaseConnected } from "@/lib/prisma";
import { SettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await auth();
  const googleConfigured = isGoogleOAuthConfigured();
  const userEmail = session?.user?.email || undefined;

  // Run real health checks on server load
  const [whatsappHealth, geminiHealth, placesHealth, cloudinaryHealth, dbConnected] = await Promise.all([
    checkWhatsAppHealth(),
    checkGeminiHealth(),
    checkPlacesHealth(),
    checkCloudinaryHealth(),
    isDatabaseConnected(),
  ]);

  const googleHealth = {
    status: (googleConfigured ? (userEmail ? "CONNECTED" : "PERMISSION_REQUIRED") : "NEEDS_CONFIGURATION") as "CONNECTED" | "PERMISSION_REQUIRED" | "NEEDS_CONFIGURATION" | "ERROR",
    message: googleConfigured
      ? userEmail
        ? `Connected as ${userEmail} with Google Business Profile scope.`
        : "Google OAuth configured. Sign in to link your Google Business Profile."
      : "Missing AUTH_GOOGLE_ID or AUTH_GOOGLE_SECRET in environment.",
  };

  const databaseHealth = {
    status: (dbConnected ? "CONNECTED" : "NEEDS_CONFIGURATION") as "CONNECTED" | "NEEDS_CONFIGURATION" | "ERROR",
    message: dbConnected
      ? "Connected & Active: PostgreSQL database responsive."
      : process.env.DATABASE_URL
      ? "PostgreSQL database not reachable at configured DATABASE_URL."
      : "Missing DATABASE_URL in environment.",
  };

  return (
    <SettingsClient
      user={session?.user || null}
      isGoogleConfigured={googleConfigured}
      initialWhatsAppHealth={whatsappHealth}
      initialGeminiHealth={geminiHealth}
      initialPlacesHealth={placesHealth}
      initialCloudinaryHealth={cloudinaryHealth}
      initialDatabaseHealth={databaseHealth}
      initialGoogleHealth={googleHealth}
    />
  );
}
