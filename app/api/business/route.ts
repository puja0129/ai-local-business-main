import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isGBPConfigured } from "@/lib/google-business";
import {
  getStoredBusiness,
  getStoredLocations,
  getStoreForUser,
  selectActiveBusiness,
  updateStoredBusiness,
  syncWithGBP,
  disconnectAccount,
  getValidAccessToken,
  verifyLocationOwnership,
  publishDueScheduledPosts,
} from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const sessionEmail = session?.user?.email || undefined;
    const sessionName = session?.user?.name || undefined;
    const sessionToken = (session as any)?.accessToken;

    // Return zero/null business data if not logged in
    if (!sessionEmail) {
      return NextResponse.json({
        business: null,
        locations: [],
        totalLocations: 0,
        syncStatus: "disconnected",
        syncMessage: "Please sign in to access your business profile.",
        actionableError: null,
        lastSyncedAt: null,
        source: "google_business_profile",
        isReal: false,
      });
    }

    const userStore = getStoreForUser(sessionEmail, sessionName);
    const effectiveEmail = sessionEmail;
    const effectiveName =
      sessionName ||
      userStore.userName ||
      (effectiveEmail ? effectiveEmail.split("@")[0] : null);

    const { searchParams } = new URL(request.url);
    const forceSync = searchParams.get("sync") === "true";

    const liveToken = effectiveEmail ? await getValidAccessToken(effectiveEmail, sessionToken) : null;
    let locations = userStore.locations;

    // Automatically sync with live Google Business Profile if user has access token and hasn't synced yet or forceSync is true
    if ((forceSync || userStore.syncStatus === "pending") && liveToken && isGBPConfigured() && effectiveEmail) {
      try {
        await syncWithGBP(liveToken, effectiveEmail, effectiveName || undefined);
        locations = getStoredLocations(effectiveEmail);
      } catch (gbpErr) {
        console.warn("[API Business] Live GBP sync notice:", gbpErr);
      }
    }

    const business = getStoredBusiness(effectiveEmail);
    const freshStore = getStoreForUser(effectiveEmail, effectiveName || undefined);

    return NextResponse.json({
      business,
      locations,
      totalLocations: locations.length,
      syncStatus: freshStore.syncStatus,
      syncMessage: freshStore.syncMessage,
      actionableError: freshStore.actionableError || null,
      lastSyncedAt: freshStore.lastSyncedAt || null,
      source: "google_business_profile",
      connectedAccount: {
        owner: effectiveName,
        email: effectiveEmail || null,
        image: session?.user?.image || null,
        isConnected: !!effectiveEmail,
        hasAccessToken: !!liveToken,
      },
    });
  } catch (error: any) {
    console.error("[API Business GET] Error:", error);
    return NextResponse.json(
      {
        business: null,
        locations: [],
        totalLocations: 0,
        syncStatus: "error",
        syncMessage: error?.message || "Failed to load business profile data",
        actionableError: null,
        source: "google_business_profile",
        connectedAccount: {
          owner: null,
          email: null,
          isConnected: false,
          hasAccessToken: false,
        },
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const userName = session?.user?.name || undefined;
    const sessionToken = (session as any)?.accessToken;

    if (!userEmail) {
      return NextResponse.json(
        { error: "Authentication required", syncStatus: "permission_denied" },
        { status: 401 }
      );
    }

    const liveToken = await getValidAccessToken(userEmail, sessionToken);

    // Action: Disconnect Google Account
    if (body.action === "disconnect") {
      disconnectAccount(userEmail);
      return NextResponse.json({
        success: true,
        message: "Google Account disconnected and isolated cache cleared.",
      });
    }

    // Action: Switch active business location
    if (body.action === "select_location" && body.locationId) {
      if (!verifyLocationOwnership(userEmail, body.locationId)) {
        return NextResponse.json(
          { error: "Unauthorized: You do not have permission to access this location." },
          { status: 403 }
        );
      }

      const selected = await selectActiveBusiness(body.locationId, userEmail, liveToken || undefined);
      if (!selected) {
        return NextResponse.json({ error: "Location not found" }, { status: 404 });
      }
      return NextResponse.json({
        success: true,
        business: selected,
        message: `Switched active profile to "${selected.name}".`,
      });
    }

    // Action: Sync GBP from Google API
    if (body.action === "sync_gbp") {
      if (!liveToken) {
        return NextResponse.json(
          {
            error: "No Google OAuth access token found in session. Please sign in with Google to grant access.",
            syncStatus: "permission_denied",
          },
          { status: 401 }
        );
      }
      const syncResult = await syncWithGBP(liveToken, userEmail, userName);
      return NextResponse.json(syncResult);
    }

    // Action: Trigger scheduled publishing check
    if (body.action === "publish_due_posts") {
      const scheduleResult = await publishDueScheduledPosts(userEmail);
      return NextResponse.json({ success: true, ...scheduleResult });
    }

    // Action: Connect real business profile directly
    if (body.action === "connect_real_business") {
      const updates: any = {
        name: body.name?.trim() || (userName ? `${userName}'s Business` : "My Business"),
        category: body.category?.trim() || "Local Business",
        address: body.address?.trim() || "",
        location: body.location?.trim() || body.address?.trim() || "Local",
        phone: body.phone?.trim() || "",
        website: body.website?.trim() || "",
        googlePlaceId: body.googlePlaceId?.trim() || body.placeId?.trim() || "",
        placeId: body.googlePlaceId?.trim() || body.placeId?.trim() || "",
        rating: typeof body.rating === "number" ? body.rating : 5.0,
        reviewCount: typeof body.reviewCount === "number" ? body.reviewCount : 0,
        isGBPConnected: true,
        verificationState: "VERIFIED",
        lastSyncAt: new Date().toISOString(),
      };
      if (updates.googlePlaceId) {
        updates.reviewLink = `https://search.google.com/local/writereview?placeid=${encodeURIComponent(updates.googlePlaceId)}`;
      }
      const updated = updateStoredBusiness(updates, userEmail);
      return NextResponse.json({
        success: true,
        business: updated,
        message: `Real business profile "${updated?.name}" connected successfully.`,
      });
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
      { error: "Failed to process request: " + (error?.message || "Unknown error") },
      { status: 500 }
    );
  }
}
