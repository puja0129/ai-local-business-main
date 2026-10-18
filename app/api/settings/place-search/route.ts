import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { searchMultiplePlaces, generateGoogleReviewUrl } from "@/lib/google-places";
import { updateStoredBusiness, getStoredBusiness } from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const body = await request.json();
    const { action, query, placeId, quickTags, autoReplyMode } = body;
    const effectiveAction = action || (query ? "search" : (placeId ? "save_place_id" : ""));

    // Action 1: Search places using Places API (New) Text Search
    if (effectiveAction === "search") {
      if (!query || typeof query !== "string" || !query.trim()) {
        return NextResponse.json({ error: "Search query is required" }, { status: 400 });
      }

      const results = await searchMultiplePlaces(query.trim());
      return NextResponse.json({
        success: true,
        results,
        count: results.length,
      });
    }

    // Action 2: Save Place ID & Review Funnel settings
    if (action === "save_place_id" || action === "save_funnel_settings") {
      const updates: any = {};

      if (placeId) {
        updates.googlePlaceId = placeId.trim();
        updates.placeId = placeId.trim();
        updates.reviewLink = generateGoogleReviewUrl(placeId.trim());
      }

      if (Array.isArray(quickTags)) {
        updates.quickTags = quickTags.filter((t: any) => typeof t === "string" && t.trim().length > 0);
      }

      if (autoReplyMode && (autoReplyMode === "auto" || autoReplyMode === "approve" || autoReplyMode === "manual")) {
        updates.autoReplyMode = autoReplyMode;
      }

      const updated = updateStoredBusiness(updates, userEmail);

      return NextResponse.json({
        success: true,
        message: "Google Place ID and Review Funnel settings updated successfully.",
        business: updated,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("[API Place Search] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to process Places search" },
      { status: 500 }
    );
  }
}
