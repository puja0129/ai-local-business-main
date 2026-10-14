import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isGBPConfigured } from "@/lib/google-business";
import { getStoredReviews, getStoredBusiness, syncWithGBP } from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const userName = session?.user?.name || undefined;
    const accessToken = (session as any)?.accessToken;

    const { searchParams } = new URL(request.url);
    const forceSync = searchParams.get("sync") === "true";

    if (forceSync && accessToken && isGBPConfigured()) {
      try {
        await syncWithGBP(accessToken, userEmail, userName);
      } catch (e) {
        console.warn("[API Reviews] On-demand sync warning:", e);
      }
    }

    const business = getStoredBusiness(userEmail);
    const storedReviews = getStoredReviews(userEmail);

    return NextResponse.json({
      reviews: storedReviews,
      count: storedReviews.length,
      isReal: true,
      businessId: business.id,
      businessName: business.name,
      rating: business.rating,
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
