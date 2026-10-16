import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getValidAccessToken, getStoredBusiness } from "@/lib/business-store";
import { checkGeminiHealth } from "@/lib/ai";
import { isDatabaseConnected } from "@/lib/prisma";
import { checkPlacesHealth } from "@/lib/google-places";
import { checkCloudinaryHealth } from "@/lib/cloudinary";
import { checkWhatsAppHealth } from "@/lib/whatsapp/client";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const service = request.nextUrl.searchParams.get("service") || "all";
  return runServiceTest(service, request);
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const service = body.service || request.nextUrl.searchParams.get("service") || "all";
  return runServiceTest(service, request);
}

async function runServiceTest(service: string, request: NextRequest) {
  try {
    const session = await auth().catch(() => null);
    const userEmail = session?.user?.email || undefined;
    const sessionToken = (session as any)?.accessToken;

    if (service === "gemini") {
      const result = await checkGeminiHealth();
      return NextResponse.json({
        service: "gemini",
        success: result.status === "CONNECTED",
        status: result.status,
        message: result.message,
      });
    }

    if (service === "database") {
      const isConnected = await isDatabaseConnected();
      return NextResponse.json({
        service: "database",
        success: isConnected,
        status: isConnected ? "CONNECTED" : "NEEDS_CONFIGURATION",
        message: isConnected
          ? "Connected & Active: PostgreSQL database responsive."
          : process.env.DATABASE_URL
          ? "Database connection failed (Check if PostgreSQL / Neon database is running)."
          : "Missing DATABASE_URL in environment.",
      });
    }

    if (service === "google" || service === "gbp") {
      const id = process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID;
      const secret = process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET;

      if (!id || !secret) {
        return NextResponse.json({
          service: "google",
          success: false,
          status: "NEEDS_CONFIGURATION",
          message: "Missing AUTH_GOOGLE_ID or AUTH_GOOGLE_SECRET in environment.",
        });
      }

      if (!userEmail) {
        return NextResponse.json({
          service: "google",
          success: false,
          status: "PERMISSION_REQUIRED",
          message: "No active Google login session. Please sign in with Google.",
        });
      }

      const token = await getValidAccessToken(userEmail, sessionToken);
      if (!token) {
        return NextResponse.json({
          service: "google",
          success: false,
          status: "PERMISSION_REQUIRED",
          message: "Google access token expired or revoked. Please sign in again.",
        });
      }

      // Test GBP account management API
      try {
        const res = await fetch("https://mybusinessaccountmanagement.googleapis.com/v1/accounts", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          const count = data.accounts?.length || 0;
          return NextResponse.json({
            service: "google",
            success: true,
            status: "CONNECTED",
            message: `Connected & Active: Verified Google Business Profile access (${count} account${count === 1 ? "" : "s"} found).`,
            accountsCount: count,
          });
        }

        const err = await res.json().catch(() => ({}));
        if (res.status === 403 || res.status === 429) {
          return NextResponse.json({
            service: "google",
            success: false,
            status: "PERMISSION_REQUIRED",
            message: "Google API quota not approved yet (Google Business Profile API access pending Google approval).",
          });
        }

        return NextResponse.json({
          service: "google",
          success: false,
          status: "ERROR",
          message: err?.error?.message || `Google API returned status ${res.status}.`,
        });
      } catch (gbpErr: any) {
        return NextResponse.json({
          service: "google",
          success: false,
          status: "ERROR",
          message: gbpErr?.message || "Failed to reach Google Business Profile API.",
        });
      }
    }

    if (service === "places") {
      const result = await checkPlacesHealth();
      return NextResponse.json({
        service: "places",
        success: result.status === "CONNECTED",
        status: result.status,
        message: result.message,
      });
    }

    if (service === "cloudinary") {
      const result = await checkCloudinaryHealth();
      return NextResponse.json({
        service: "cloudinary",
        success: result.status === "CONNECTED",
        status: result.status,
        message: result.message,
      });
    }

    if (service === "whatsapp") {
      const result = await checkWhatsAppHealth();
      return NextResponse.json({
        service: "whatsapp",
        success: result.status === "CONNECTED",
        status: result.status,
        message: result.message,
      });
    }

    // Default: test all 6 services
    let googleStatus: { success: boolean; status: string; message: string } = {
      success: false,
      status: "NEEDS_CONFIGURATION",
      message: "Missing Google OAuth credentials.",
    };

    const gId = process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID;
    const gSecret = process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET;
    if (!gId || !gSecret) {
      googleStatus = {
        success: false,
        status: "NEEDS_CONFIGURATION",
        message: "Missing AUTH_GOOGLE_ID or AUTH_GOOGLE_SECRET in environment.",
      };
    } else if (!userEmail) {
      googleStatus = {
        success: false,
        status: "PERMISSION_REQUIRED",
        message: "Sign in with Google required to verify GBP permissions.",
      };
    } else {
      const token = await getValidAccessToken(userEmail, sessionToken);
      if (token) {
        googleStatus = {
          success: true,
          status: "CONNECTED",
          message: "Connected & Active: Valid Google OAuth & GBP token available.",
        };
      } else {
        googleStatus = {
          success: false,
          status: "PERMISSION_REQUIRED",
          message: "Google access token expired or revoked. Please sign in again.",
        };
      }
    }

    const [gemini, dbOk, places, cloudinary, whatsapp] = await Promise.all([
      checkGeminiHealth(),
      isDatabaseConnected(),
      checkPlacesHealth(),
      checkCloudinaryHealth(),
      checkWhatsAppHealth(),
    ]);

    return NextResponse.json({
      success: true,
      services: {
        gemini: {
          success: gemini.status === "CONNECTED",
          status: gemini.status,
          message: gemini.message,
        },
        database: {
          success: dbOk,
          status: dbOk ? "CONNECTED" : "NEEDS_CONFIGURATION",
          message: dbOk
            ? "Connected & Active: PostgreSQL responsive."
            : "Database server not reachable at configured DATABASE_URL.",
        },
        google: googleStatus,
        places: {
          success: places.status === "CONNECTED",
          status: places.status,
          message: places.message,
        },
        cloudinary: {
          success: cloudinary.status === "CONNECTED",
          status: cloudinary.status,
          message: cloudinary.message,
        },
        whatsapp: {
          success: whatsapp.status === "CONNECTED",
          status: whatsapp.status,
          message: whatsapp.message,
        },
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Internal test error",
      },
      { status: 500 }
    );
  }
}
