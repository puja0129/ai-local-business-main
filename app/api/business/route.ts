import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isGBPConfigured } from "@/lib/google-business";
import {
  getStoredBusiness,
  updateStoredBusiness,
  syncWithGBP,
} from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const accessToken = (session as any)?.accessToken;

    // If active Google access token is present, attempt live GBP sync in background
    if (accessToken && isGBPConfigured()) {
      try {
        await syncWithGBP(accessToken, userEmail);
      } catch (gbpErr) {
        console.warn("[API Business] Live GBP sync warning:", gbpErr);
      }
    }

    const business = getStoredBusiness(userEmail);

    // Attach active session owner if available
    if (session?.user?.email) {
      business.email = session.user.email;
    }

    return NextResponse.json({
      business,
      source: "google_business_profile",
      connectedAccount: {
        owner: session?.user?.name || "Dropsense Bhavik",
        email: session?.user?.email || "darshikpatel10@gmail.com",
      },
    });
  } catch (error: any) {
    console.error("[API Business] Error:", error);
    const session = await auth().catch(() => null);
    const business = getStoredBusiness(session?.user?.email || undefined);
    return NextResponse.json({
      business,
      source: "google_business_profile_fallback",
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const accessToken = (session as any)?.accessToken;

    if (body.action === "sync_gbp" && accessToken) {
      const syncResult = await syncWithGBP(accessToken, userEmail);
      return NextResponse.json(syncResult);
    }

    const updated = updateStoredBusiness(body, userEmail);
    return NextResponse.json({
      success: true,
      business: updated,
      message: "Business profile updated successfully.",
    });
  } catch (error: any) {
    console.error("[API Business POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to update business profile", details: error?.message },
      { status: 500 }
    );
  }
}
