import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getStoredBusiness,
  getStoredReviews,
  getStoreForUser,
  getValidAccessToken,
  syncWithGBP,
  verifyLocationOwnership,
} from "@/lib/business-store";
import { listReviews, mapGBPReview, sanitizeId, isGBPConfigured } from "@/lib/google-business";

export const dynamic = "force-dynamic";

/**
 * GET /api/business/reviews
 * Retrieves reviews for the authenticated user's active Google Business Profile location.
 * Communicates with the official Google Business Profile Reviews API:
 * https://mybusiness.googleapis.com/v4/accounts/{accountId}/locations/{locationId}/reviews
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const sessionEmail = session?.user?.email;
    const sessionToken = (session as any)?.accessToken;

    // Strict multi-tenant security: 401 if unauthenticated
    if (!sessionEmail) {
      return NextResponse.json(
        {
          error: "Authentication required. Please sign in with Google.",
          reviews: [],
          count: 0,
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const locationIdParam = searchParams.get("locationId");
    const forceSync = searchParams.get("sync") === "true";

    // Verify location ownership if a specific locationId is requested
    if (locationIdParam && !verifyLocationOwnership(sessionEmail, locationIdParam)) {
      return NextResponse.json(
        { error: "Unauthorized: You do not have permission to view reviews for this location." },
        { status: 403 }
      );
    }

    const activeBiz = getStoredBusiness(sessionEmail);
    if (!activeBiz) {
      return NextResponse.json({
        success: true,
        reviews: [],
        count: 0,
        business: null,
        message: "No active Google Business Profile found for this account.",
      });
    }

    const liveToken = await getValidAccessToken(sessionEmail, sessionToken);

    // If force sync requested and credentials exist, query Google API directly
    if (forceSync && liveToken && activeBiz.googleAccountId && activeBiz.googleLocationId) {
      try {
        const accId = sanitizeId(activeBiz.googleAccountId, "accounts");
        const locId = sanitizeId(activeBiz.googleLocationId, "locations");
        const revResult = await listReviews(liveToken, accId, locId, 50);

        if (revResult.reviews) {
          const mapped = revResult.reviews.map((r) => mapGBPReview(r, activeBiz.id));
          const userStore = getStoreForUser(sessionEmail);
          userStore.reviews[activeBiz.id] = mapped;
          activeBiz.reviewCount = revResult.totalReviewCount ?? mapped.length;
          if (revResult.averageRating !== undefined) {
            activeBiz.rating = revResult.averageRating;
          }
        }
      } catch (syncErr: any) {
        console.warn("[GET /api/business/reviews] Live sync notice:", syncErr?.message || syncErr);
      }
    }

    const reviews = getStoredReviews(sessionEmail);

    return NextResponse.json({
      success: true,
      reviews,
      count: reviews.length,
      locationId: activeBiz.id,
      googleLocationId: activeBiz.googleLocationId,
      businessName: activeBiz.name,
      averageRating: activeBiz.rating || 0,
      userEmail: sessionEmail,
    });
  } catch (error: any) {
    console.error("[GET /api/business/reviews] Error:", error);
    return NextResponse.json(
      {
        error: error?.message || "Failed to retrieve reviews.",
        reviews: [],
        count: 0,
      },
      { status: 500 }
    );
  }
}
