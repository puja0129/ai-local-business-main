import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getStoredBusiness, getStoreForUser } from "@/lib/business-store";
import { prisma } from "@/lib/prisma";
import { searchNearbyCompetitors } from "@/lib/google-places";
import { analyzeCompetitors } from "@/lib/ai/competitor-analysis";

export const dynamic = "force-dynamic";

const DEFAULT_LAT = 23.033863;
const DEFAULT_LNG = 72.50766;

export async function GET() {
  try {
    const session = await auth();
    const sessionEmail = session?.user?.email || undefined;
    const sessionName = session?.user?.name || undefined;
    const userStore = getStoreForUser(sessionEmail, sessionName);
    const effectiveEmail = sessionEmail || userStore.userEmail || "darshikpatel10@gmail.com";
    const business = getStoredBusiness(effectiveEmail);

    if (!business) {
      return NextResponse.json({
        competitors: [],
        comparisonSummary: null,
      });
    }

    // Try finding stored competitors in Prisma
    let dbCompetitors = await prisma.competitor.findMany({
      where: { businessId: business.id },
      orderBy: { reviewCount: "desc" },
    });

    let comparisonSummary: any = null;

    // If none found in DB, run searchNearbyCompetitors using Places API
    if (dbCompetitors.length === 0) {
      const placesNearby = await searchNearbyCompetitors({
        centerLat: DEFAULT_LAT,
        centerLng: DEFAULT_LNG,
        radiusMeters: 3000,
      });

      if (placesNearby.length > 0) {
        // Run Gemini analysis "how to beat them"
        const geminiResult = await analyzeCompetitors(
          business as any,
          placesNearby.map((p) => ({
            id: p.id,
            businessId: business.id,
            name: p.name,
            location: p.address || business.location || "Ahmedabad",
            rating: p.rating || 4.5,
            reviewCount: p.reviewCount || 10,
            photoCount: p.photoCount || 5,
            website: p.website || null,
            createdAt: new Date().toISOString(),
          }))
        );

        comparisonSummary = geminiResult.analysis;
        const summaryText = JSON.stringify(geminiResult.analysis);

        // Store competitors in DB
        for (const p of placesNearby) {
          try {
            await prisma.competitor.create({
              data: {
                businessId: business.id,
                name: p.name,
                location: p.address || business.location || "Ahmedabad",
                rating: p.rating || 4.5,
                reviewCount: p.reviewCount || 10,
                photoCount: p.photoCount || 5,
                website: p.website || null,
                address: p.address || null,
                placeId: p.id,
                comparisonSummary: summaryText,
                lastAnalyzedAt: new Date(),
              },
            });
          } catch (e) {
            console.warn("[Competitors GET] Insert error:", e);
          }
        }

        dbCompetitors = await prisma.competitor.findMany({
          where: { businessId: business.id },
          orderBy: { reviewCount: "desc" },
        });
      }
    } else {
      // Parse comparisonSummary if exists
      const firstSummary = dbCompetitors.find((c) => c.comparisonSummary)?.comparisonSummary;
      if (firstSummary) {
        try {
          comparisonSummary = JSON.parse(firstSummary);
        } catch {
          comparisonSummary = { summary: firstSummary, strengths: [], weaknesses: [], recommendedActions: [] };
        }
      }
    }

    return NextResponse.json({
      competitors: dbCompetitors.map((c) => ({
        id: c.id,
        businessId: c.businessId,
        name: c.name,
        location: c.location || business.location,
        rating: c.rating,
        reviewCount: c.reviewCount,
        photoCount: c.photoCount,
        website: c.website,
        address: c.address,
        placeId: c.placeId,
      })),
      comparisonSummary,
      business,
    });
  } catch (error: any) {
    console.error("[Competitors GET] Error:", error);
    return NextResponse.json({ competitors: [], comparisonSummary: null }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const business = getStoredBusiness(userEmail);

    if (!business) {
      return NextResponse.json({ error: "Business not found" }, { status: 404 });
    }

    // Action: Re-scan 3km radius via Places API searchNearby & Gemini analysis
    if (body.action === "scan" || body.action === "refresh") {
      const placesNearby = await searchNearbyCompetitors({
        centerLat: DEFAULT_LAT,
        centerLng: DEFAULT_LNG,
        radiusMeters: 3000,
      });

      const geminiResult = await analyzeCompetitors(
        business as any,
        placesNearby.map((p) => ({
          id: p.id,
          businessId: business.id,
          name: p.name,
          location: p.address || business.location || "Ahmedabad",
          rating: p.rating || 4.5,
          reviewCount: p.reviewCount || 10,
          photoCount: p.photoCount || 5,
          website: p.website || null,
          createdAt: new Date().toISOString(),
        }))
      );

      const summaryText = JSON.stringify(geminiResult.analysis);

      // Clean old and save new
      await prisma.competitor.deleteMany({ where: { businessId: business.id } });

      for (const p of placesNearby) {
        await prisma.competitor.create({
          data: {
            businessId: business.id,
            name: p.name,
            location: p.address || business.location || "Ahmedabad",
            rating: p.rating || 4.5,
            reviewCount: p.reviewCount || 10,
            photoCount: p.photoCount || 5,
            website: p.website || null,
            address: p.address || null,
            placeId: p.id,
            comparisonSummary: summaryText,
            lastAnalyzedAt: new Date(),
          },
        });
      }

      const updated = await prisma.competitor.findMany({
        where: { businessId: business.id },
        orderBy: { reviewCount: "desc" },
      });

      return NextResponse.json({
        success: true,
        competitors: updated,
        comparisonSummary: geminiResult.analysis,
        message: "Scanned top 10 competitors within 3 km radius via Google Places API & Gemini.",
      });
    }

    // Manual add
    const { name, location, rating, reviewCount, photoCount, website } = body;
    if (!name?.trim()) {
      return NextResponse.json({ error: "Competitor name is required" }, { status: 400 });
    }

    const created = await prisma.competitor.create({
      data: {
        businessId: business.id,
        name: name.trim(),
        location: location || business.location || "Ahmedabad",
        rating: Number(rating) || 4.5,
        reviewCount: Number(reviewCount) || 10,
        photoCount: Number(photoCount) || 5,
        website: website || null,
      },
    });

    return NextResponse.json({ success: true, competitor: created });
  } catch (err: any) {
    console.error("[Competitors POST] Error:", err);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
