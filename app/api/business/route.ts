import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isGBPConfigured } from "@/lib/google-business";
import {
  getStoredBusiness,
  getStoredLocations,
  selectActiveBusiness,
  updateStoredBusiness,
  syncWithGBP,
} from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const userName = session?.user?.name || undefined;
    const accessToken = (session as any)?.accessToken;

    const { searchParams } = new URL(request.url);
    const forceSync = searchParams.get("sync") === "true";

    let locations = getStoredLocations(userEmail);

    // Only attempt live GBP sync if explicitly requested or if user has no locations yet
    if ((forceSync || locations.length === 0) && accessToken && isGBPConfigured()) {
      try {
        await syncWithGBP(accessToken, userEmail, userName);
        locations = getStoredLocations(userEmail);
      } catch (gbpErr) {
        console.warn("[API Business] Live GBP sync warning:", gbpErr);
      }
    }

    const business = getStoredBusiness(userEmail);

    // Attach active session owner if available
    if (userEmail && business) {
      business.email = userEmail;
    }

    return NextResponse.json({
      business,
      locations,
      totalLocations: locations.length,
      source: "google_business_profile",
      connectedAccount: {
        owner: userName || (userEmail ? userEmail.split("@")[0] : "Google User"),
        email: userEmail || null,
        isConnected: !!accessToken || !!userEmail,
      },
    });
  } catch (error: any) {
    console.error("[API Business] Error:", error);
    const session = await auth().catch(() => null);
    const business = getStoredBusiness(session?.user?.email || undefined);
    const locations = getStoredLocations(session?.user?.email || undefined);
    return NextResponse.json({
      business,
      locations,
      totalLocations: locations.length,
      source: "google_business_profile_fallback",
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const userName = session?.user?.name || undefined;
    const accessToken = (session as any)?.accessToken;

    // Action: Switch active business
    if (body.action === "select_location" && body.locationId) {
      const selected = await selectActiveBusiness(body.locationId, userEmail, accessToken);
      if (!selected) {
        return NextResponse.json({ error: "Location not found" }, { status: 404 });
      }
      return NextResponse.json({
        success: true,
        business: selected,
        message: `Switched active profile to "${selected.name}".`,
      });
    }

    // Action: Sync GBP from Google
    if (body.action === "sync_gbp" && accessToken) {
      const syncResult = await syncWithGBP(accessToken, userEmail, userName);
      return NextResponse.json(syncResult);
    }

    // Update active business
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
