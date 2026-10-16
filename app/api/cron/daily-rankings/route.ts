import { NextRequest, NextResponse } from "next/server";
import { verifyCronOrSession } from "@/lib/cron-auth";
import { prisma } from "@/lib/prisma";
import { scanKeywordGrid5x5 } from "@/lib/google-places";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleDailyRankingsCron(request);
}

export async function POST(request: NextRequest) {
  return handleDailyRankingsCron(request);
}

async function handleDailyRankingsCron(request: NextRequest) {
  try {
    const authCheck = await verifyCronOrSession(request);
    if (!authCheck.authorized) {
      return NextResponse.json({ error: authCheck.reason }, { status: 401 });
    }

    const keywords = await prisma.rankingKeyword.findMany({
      where: { isActive: true },
      include: { business: true },
    });

    const scannedResults = [];

    for (const kw of keywords) {
      const biz = kw.business;
      const scan = await scanKeywordGrid5x5({
        keyword: kw.keyword,
        centerLat: kw.centerLat,
        centerLng: kw.centerLng,
        businessName: biz?.name || "Business",
        businessPlaceId: biz?.placeId || biz?.googlePlaceId || undefined,
      });

      // Save snapshots
      await prisma.rankingSnapshot.createMany({
        data: scan.points.map((p) => ({
          keywordId: kw.id,
          businessId: kw.businessId,
          pointLat: p.pointLat,
          pointLng: p.pointLng,
          gridX: p.gridX,
          gridY: p.gridY,
          position: p.position,
          placeName: p.placeName || biz?.name,
          placeId: p.placeId || biz?.placeId || null,
        })),
      });

      scannedResults.push({
        keywordId: kw.id,
        keyword: kw.keyword,
        averageRank: scan.averageRank,
        topRank: scan.topRank,
      });

      // ActivityLog
      await prisma.activityLog.create({
        data: {
          businessId: kw.businessId,
          action: "daily_rankings",
          entityType: "ranking",
          entityId: kw.id,
          details: {
            keyword: kw.keyword,
            averageRank: scan.averageRank,
            topRank: scan.topRank,
            gridPointsCount: scan.points.length,
          },
          status: "success",
        },
      });
    }

    return NextResponse.json({
      success: true,
      scannedCount: scannedResults.length,
      rankings: scannedResults,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("[Daily Rankings Cron Error]:", err);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
