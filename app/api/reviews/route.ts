import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isGBPConfigured } from "@/lib/google-business";
import {
  getStoredReviews,
  getStoredBusiness,
  getStoreForUser,
  syncWithGBP,
  getValidAccessToken,
} from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await auth();
    const sessionEmail = session?.user?.email || undefined;
    const sessionName = session?.user?.name || undefined;
    const sessionToken = (session as any)?.accessToken;

    // Return zero reviews if not logged in
    if (!sessionEmail) {
      return NextResponse.json({
        reviews: [],
        count: 0,
        isReal: false,
        businessId: null,
        businessName: null,
        rating: 0,
      });
    }

    const userStore = getStoreForUser(sessionEmail, sessionName);
    const effectiveEmail = sessionEmail;
    const effectiveName = sessionName || userStore.userName || undefined;

    const validToken = effectiveEmail
      ? await getValidAccessToken(effectiveEmail, sessionToken)
      : sessionToken;

    const { searchParams } = new URL(request.url);
    const forceSync = searchParams.get("sync") === "true";

    if (forceSync && validToken && isGBPConfigured() && effectiveEmail) {
      try {
        await syncWithGBP(validToken, effectiveEmail, effectiveName);
      } catch (e) {
        console.warn("[API Reviews] On-demand sync warning:", e);
      }
    }

    const business = getStoredBusiness(effectiveEmail);
    const storedReviews = getStoredReviews(effectiveEmail);

    return NextResponse.json({
      reviews: storedReviews,
      count: storedReviews.length,
      isReal: true,
      businessId: business?.id || null,
      businessName: business?.name || null,
      rating: business?.rating || 0,
    });
  } catch (error: any) {
    console.error("[API Reviews] Error:", error);
    const session = await auth().catch(() => null);
    const userStore = getStoreForUser(session?.user?.email || undefined);
    const effectiveEmail = session?.user?.email || userStore.userEmail || undefined;
    const storedReviews = getStoredReviews(effectiveEmail);
    return NextResponse.json({
      reviews: storedReviews,
      count: storedReviews.length,
      isReal: true,
    });
  }
}
