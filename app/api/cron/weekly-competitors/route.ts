import { NextRequest, NextResponse } from "next/server";
import { verifyCronOrSession } from "@/lib/cron-auth";
import { prisma } from "@/lib/prisma";
import { searchNearbyCompetitors } from "@/lib/google-places";
import { analyzeCompetitors } from "@/lib/ai/competitor-analysis";

export const dynamic = "force-dynamic";

const DEFAULT_LAT = 23.033863;
const DEFAULT_LNG = 72.50766;

export async function GET(request: NextRequest) {
  return handleWeeklyCompetitorsCron(request);
}

export async function POST(request: NextRequest) {
  return handleWeeklyCompetitorsCron(request);
}

async function handleWeeklyCompetitorsCron(request: NextRequest) {
  try {
    const authCheck = await verifyCronOrSession(request);
    if (!authCheck.authorized) {
      return NextResponse.json({ error: authCheck.reason }, { status: 401 });
    }

    const businesses = await prisma.business.findMany();
    const results = [];

    for (const biz of businesses) {
      const placesNearby = await searchNearbyCompetitors({
        centerLat: DEFAULT_LAT,
        centerLng: DEFAULT_LNG,
        radiusMeters: 3000,
      });

      const geminiResult = await analyzeCompetitors(
        biz as any,
        placesNearby.map((p) => ({
          id: p.id,
          businessId: biz.id,
          name: p.name,
          location: p.address || biz.location || "Ahmedabad",
          rating: p.rating || 4.5,
          reviewCount: p.reviewCount || 10,
          photoCount: p.photoCount || 5,
          website: p.website || null,
          createdAt: new Date().toISOString(),
        }))
      );

      const summaryText = JSON.stringify(geminiResult.analysis);

      // Clean old and save fresh
      await prisma.competitor.deleteMany({ where: { businessId: biz.id } });

      for (const p of placesNearby) {
        await prisma.competitor.create({
          data: {
            businessId: biz.id,
            name: p.name,
            location: p.address || biz.location || "Ahmedabad",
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

      // Log in ActivityLog
      await prisma.activityLog.create({
        data: {
          businessId: biz.id,
          action: "weekly_competitor",
          entityType: "competitor",
          details: {
            competitorCount: placesNearby.length,
            summary: geminiResult.analysis.summary?.slice(0, 100),
          },
          status: "success",
        },
      });

      results.push({
        businessId: biz.id,
        businessName: biz.name,
        competitorsCount: placesNearby.length,
      });
    }

    return NextResponse.json({
      success: true,
      refreshedBusinesses: results.length,
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("[Weekly Competitors Cron Error]:", err);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
