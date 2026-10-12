import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listAccounts, listLocations, listReviews, mapGBPReview, isGBPConfigured } from "@/lib/google-business";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import type { Review } from "@/types";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const user = session?.user;

    if (!user) {
      return NextResponse.json({
        reviews: [],
        message: "No user signed in.",
      });
    }

    const accessToken = (session as any)?.accessToken;
    let liveReviews: Review[] = [];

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
            liveReviews = gbpReviews.map((r) => mapGBPReview(r, `biz-${user.id || "live"}`));
          }
        }
      } catch (gbpErr) {
        console.warn("[API Reviews] GBP reviews fetch error:", gbpErr);
      }
    }

    // Check Supabase if configured
    if (liveReviews.length === 0 && isSupabaseConfigured() && supabase) {
      try {
        const { data: dbReviews, error } = await supabase
          .from("reviews")
          .select("*")
          .order("published_at", { ascending: false });

        if (!error && dbReviews && dbReviews.length > 0) {
          liveReviews = dbReviews.map((r) => ({
            id: r.id,
            businessId: r.business_id,
            googleReviewId: r.google_review_id,
            reviewerName: r.reviewer_name,
            reviewerPhoto: r.reviewer_photo,
            rating: r.rating,
            comment: r.comment,
            publishedAt: r.published_at,
            replyText: r.reply_text,
            replyPublishedAt: r.reply_published_at,
            isReplied: r.is_replied,
            isDemo: false,
          }));
        }
      } catch (dbErr) {
        console.warn("[API Reviews] Supabase query error:", dbErr);
      }
    }

    return NextResponse.json({
      reviews: liveReviews,
      count: liveReviews.length,
      isReal: true,
    });
  } catch (error: any) {
    console.error("[API Reviews] Error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve reviews", details: error?.message },
      { status: 500 }
    );
  }
}
