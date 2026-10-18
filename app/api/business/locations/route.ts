import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getStoredLocations,
  getStoredBusiness,
  getStoreForUser,
  syncWithGBP,
  getValidAccessToken,
} from "@/lib/business-store";
import { isGBPConfigured } from "@/lib/google-business";

export const dynamic = "force-dynamic";

/**
 * GET /api/business/locations
 * Retrieves accessible Google Business Profile locations for the authenticated user.
 * Communicates with the official Google Business Information API:
 * https://mybusinessbusinessinformation.googleapis.com/v1/accounts/{accountId}/locations
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const sessionEmail = session?.user?.email;
    const sessionName = session?.user?.name || undefined;
    const sessionToken = (session as any)?.accessToken;

    // Strict multi-tenant security: 401 if unauthenticated
    if (!sessionEmail) {
      return NextResponse.json(
        {
          error: "Authentication required. Please sign in with Google.",
          locations: [],
          totalLocations: 0,
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const forceSync = searchParams.get("sync") === "true";

    const userStore = getStoreForUser(sessionEmail, sessionName);
    const liveToken = await getValidAccessToken(sessionEmail, sessionToken);

    if ((forceSync || userStore.syncStatus === "pending") && liveToken && isGBPConfigured()) {
      try {
        await syncWithGBP(liveToken, sessionEmail, sessionName);
      } catch (err: any) {
        console.warn("[GET /api/business/locations] Sync notice:", err?.message || err);
      }
    }

    const freshStore = getStoreForUser(sessionEmail, sessionName);
    const locations = getStoredLocations(sessionEmail);
    const activeLocation = getStoredBusiness(sessionEmail);

    if (locations.length === 0) {
      return NextResponse.json({
        success: true,
        locations: [],
        totalLocations: 0,
        activeLocation: null,
        syncStatus: freshStore.syncStatus,
        message:
          freshStore.syncMessage ||
          "No business locations found for this account. Create or claim a location on https://business.google.com.",
        actionableError: freshStore.actionableError || null,
      });
    }

    return NextResponse.json({
      success: true,
      locations,
      totalLocations: locations.length,
      activeLocation,
      syncStatus: freshStore.syncStatus,
      lastSyncedAt: freshStore.lastSyncedAt || null,
      userEmail: sessionEmail,
    });
  } catch (error: any) {
    console.error("[GET /api/business/locations] Error:", error);
    return NextResponse.json(
      {
        error: error?.message || "Failed to retrieve locations.",
        locations: [],
        totalLocations: 0,
      },
      { status: 500 }
    );
  }
}
