import { NextResponse } from "next/server";
import { auth, isGoogleOAuthConfigured } from "@/lib/auth";
import {
  getStoredBusiness,
  getStoredLocations,
  getStoreForUser,
  getValidAccessToken,
} from "@/lib/business-store";
import { checkWhatsAppHealth } from "@/lib/whatsapp/client";
import { checkGeminiHealth } from "@/lib/ai";
import { checkPlacesHealth } from "@/lib/google-places";
import { checkCloudinaryHealth } from "@/lib/cloudinary";
import { isDatabaseConnected } from "@/lib/prisma";
import { checkSupabaseHealth } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const isGoogleConfigured = isGoogleOAuthConfigured();
    const sessionEmail = session?.user?.email || undefined;
    const sessionName = session?.user?.name || undefined;
    const sessionToken = (session as any)?.accessToken;

    const userStore = getStoreForUser(sessionEmail, sessionName);
    const effectiveEmail = sessionEmail || userStore.userEmail || undefined;
    const effectiveName =
      sessionName ||
      userStore.userName ||
      (effectiveEmail ? effectiveEmail.split("@")[0] : null);
    const liveToken = effectiveEmail ? await getValidAccessToken(effectiveEmail, sessionToken) : null;
    const business = getStoredBusiness(effectiveEmail);
    const locations = getStoredLocations(effectiveEmail);
    const isAuthenticated = !!effectiveEmail;

    // Run external health checks in parallel
    const [whatsappResult, geminiResult, placesResult, cloudinaryResult, dbConnected, supabaseResult] = await Promise.all([
      checkWhatsAppHealth(),
      checkGeminiHealth(),
      checkPlacesHealth(),
      checkCloudinaryHealth(),
      isDatabaseConnected(),
      checkSupabaseHealth(),
    ]);

    const databaseResult = {
      status: dbConnected ? "CONNECTED" : "NEEDS_CONFIGURATION" as const,
      message: dbConnected
        ? "Connected & Active: PostgreSQL database responsive."
        : process.env.DATABASE_URL
        ? "PostgreSQL database not reachable at configured DATABASE_URL."
        : "Missing DATABASE_URL in environment.",
    };

    // Map business profile apiStatus
    let apiStatus:
      | "disconnected"
      | "connected"
      | "no_profile"
      | "permission_denied"
      | "api_not_enabled"
      | "token_expired"
      | "quota_exceeded"
      | "error"
      | "pending"
      | "synced" = "disconnected";

    if (!isAuthenticated) {
      apiStatus = "disconnected";
    } else if (userStore.syncStatus === "synced") {
      apiStatus = locations.length > 0 ? "connected" : "no_profile";
    } else {
      apiStatus = userStore.syncStatus;
    }

    const hasPermission =
      isAuthenticated &&
      apiStatus !== "permission_denied" &&
      apiStatus !== "api_not_enabled" &&
      apiStatus !== "token_expired";

    return NextResponse.json({
      googleIdentity: {
        isAuthenticated,
        email: effectiveEmail || null,
        name: effectiveName || (effectiveEmail ? effectiveEmail.split("@")[0] : null),
        image: session?.user?.image || null,
        isConfigured: isGoogleConfigured,
      },
      businessProfile: {
        isConfigured: isGoogleConfigured,
        hasPermission,
        hasAccessToken: !!liveToken,
        apiStatus,
        accountCount: locations.length > 0 ? 1 : 0,
        locationCount: locations.length,
        selectedLocation: business,
        lastSyncedAt: userStore.lastSyncedAt || null,
        syncMessage: userStore.syncMessage,
        actionableError: userStore.actionableError || null,
      },
      // Backwards-compatible fields for existing components
      googleOAuth: {
        status: isGoogleConfigured ? "CONNECTED" : "NEEDS_CONFIGURATION",
        message: isGoogleConfigured
          ? "Google OAuth client ID & secret configured."
          : "Missing AUTH_GOOGLE_ID or AUTH_GOOGLE_SECRET.",
      },
      userSession: {
        status: isAuthenticated ? "CONNECTED" : "NOT_CONNECTED",
        userEmail: effectiveEmail || null,
        userName: effectiveName || null,
        message: isAuthenticated
          ? `Signed in as ${effectiveEmail}`
          : "No active Google user session.",
      },
      whatsapp: whatsappResult,
      gemini: geminiResult,
      database: databaseResult,
      places: placesResult,
      cloudinary: cloudinaryResult,
      supabase: supabaseResult,
      openai: geminiResult,
    });
  } catch (error: any) {
    console.error("[Integrations Status API] Error checking status:", error);
    return NextResponse.json(
      { error: "Failed to verify integration status" },
      { status: 500 }
    );
  }
}
