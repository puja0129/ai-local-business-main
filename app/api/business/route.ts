import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listAccounts, listLocations, isGBPConfigured } from "@/lib/google-business";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const user = session?.user;

    if (!user) {
      return NextResponse.json({
        business: null,
        message: "No user signed in.",
      });
    }

    // Check if Supabase has a stored business for this user
    if (isSupabaseConfigured() && supabase && user.id) {
      try {
        const { data: existingBusiness } = await supabase
          .from("businesses")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        if (existingBusiness) {
          return NextResponse.json({
            business: {
              id: existingBusiness.id,
              userId: existingBusiness.user_id,
              name: existingBusiness.name,
              category: existingBusiness.category || "Business",
              location: existingBusiness.location || "",
              address: existingBusiness.address || "",
              phone: existingBusiness.phone || "",
              website: existingBusiness.website || "",
              email: existingBusiness.email || user.email || "",
              rating: Number(existingBusiness.rating) || 0,
              reviewCount: existingBusiness.review_count || 0,
              photoCount: existingBusiness.photo_count || 0,
              isDemo: false,
            },
            source: "supabase",
          });
        }
      } catch (err) {
        console.warn("[API Business] Supabase query error:", err);
      }
    }

    // Try fetching live Google Business Profile accounts and locations if access token is available
    const accessToken = (session as any)?.accessToken;
    let liveLocation: any = null;

    if (accessToken && isGBPConfigured()) {
      try {
        const accounts = await listAccounts(accessToken);
        if (accounts.length > 0) {
          const accountId = accounts[0].name.split("/").pop() || "";
          const locations = await listLocations(accessToken, accountId);
          if (locations.length > 0) {
            liveLocation = locations[0];
          }
        }
      } catch (gbpErr) {
        console.warn("[API Business] GBP live fetch skipped/error:", gbpErr);
      }
    }

    const businessName = liveLocation?.title || user.name ? `${user.name}'s Business` : "My Business";
    const businessLocation = liveLocation?.storefrontAddress?.locality || "";
    const businessPhone = liveLocation?.primaryPhone || "";
    const businessWebsite = liveLocation?.websiteUri || "";

    const business = {
      id: `biz-${user.id || "live"}`,
      userId: user.id || "current-user",
      name: businessName,
      category: liveLocation?.primaryCategory?.displayName || "Local Business",
      location: businessLocation,
      address: liveLocation?.storefrontAddress?.addressLines?.join(", ") || "",
      phone: businessPhone,
      website: businessWebsite,
      email: user.email || "",
      rating: 0,
      reviewCount: 0,
      photoCount: 0,
      isDemo: false,
      googleLocationId: liveLocation?.name || null,
    };

    return NextResponse.json({
      business,
      source: liveLocation ? "google_business_profile" : "user_session",
    });
  } catch (error: any) {
    console.error("[API Business] Error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve business profile", details: error?.message },
      { status: 500 }
    );
  }
}
