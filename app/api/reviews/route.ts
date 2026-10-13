import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  listAccounts,
  listLocations,
  listReviews,
  mapGBPReview,
  isGBPConfigured,
} from "@/lib/google-business";
import { getStoredReviews, getStoredBusiness } from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const accessToken = (session as any)?.accessToken;
    const business = getStoredBusiness(userEmail);
    let storedReviews = getStoredReviews(userEmail);

    // Attempt live GBP reviews sync if Google OAuth token is present
    if (accessToken && isGBPConfigured()) {
      try {
        const accounts = await listAccounts(accessToken);
        if (accounts.length > 0) {
          const accountId = accounts[0].name.split("/").pop() || "";
          const locations = await listLocations(accessToken, accountId);
          if (locations.length > 0) {
            const locationId = locations[0].name.split("/").pop() || "";
            const gbpReviews = await listReviews(accessToken, accountId, locationId);
            if (gbpReviews && gbpReviews.length > 0) {
              const liveMapped = gbpReviews.map((r) => mapGBPReview(r, business.id));
              const liveIds = new Set(liveMapped.map((r) => r.googleReviewId || r.id));
              const remaining = storedReviews.filter((r) => !liveIds.has(r.googleReviewId || r.id));
              storedReviews = [...liveMapped, ...remaining];
            }
          }
        }
      } catch (gbpErr) {
        console.warn("[API Reviews] GBP live reviews fetch notice:", gbpErr);
      }
    }

    return NextResponse.json({
      reviews: storedReviews,
      count: storedReviews.length,
      isReal: true,
      businessId: business.id,
      businessName: business.name,
    });
  } catch (error: any) {
    console.error("[API Reviews] Error:", error);
    const session = await auth().catch(() => null);
    const storedReviews = getStoredReviews(session?.user?.email || undefined);
    return NextResponse.json({
      reviews: storedReviews,
      count: storedReviews.length,
      isReal: true,
    });
  }
}
