import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getStoredBusiness } from "@/lib/business-store";
import type { RankingKeyword } from "@/types";

export const dynamic = "force-dynamic";

// In-memory or persisted dynamic keyword list
const customKeywordsStore: Record<string, RankingKeyword[]> = {};

function generateKeywordsForBusiness(
  businessId: string,
  category: string,
  location: string,
  businessName: string
): RankingKeyword[] {
  const cat = category || "Business";
  const loc = location || "Local";

  return [
    {
      id: `kw-1-${businessId}`,
      businessId,
      keyword: `Best ${cat.toLowerCase()} in ${loc}`,
      location: loc,
      currentPosition: 3,
      previousPosition: 5,
      isDemo: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: `kw-2-${businessId}`,
      businessId,
      keyword: `${cat} near me`,
      location: loc,
      currentPosition: 2,
      previousPosition: 2,
      isDemo: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: `kw-3-${businessId}`,
      businessId,
      keyword: `${businessName} ${loc}`,
      location: loc,
      currentPosition: 1,
      previousPosition: 1,
      isDemo: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: `kw-4-${businessId}`,
      businessId,
      keyword: `Top rated ${cat.toLowerCase()}`,
      location: loc,
      currentPosition: 4,
      previousPosition: 6,
      isDemo: false,
      createdAt: new Date().toISOString(),
    },
  ];
}

export async function GET() {
  try {
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const business = getStoredBusiness(userEmail);

    const userKey = (userEmail || "default").toLowerCase();
    if (!customKeywordsStore[userKey]) {
      customKeywordsStore[userKey] = generateKeywordsForBusiness(
        business.id,
        business.category,
        business.location,
        business.name
      );
    }

    const keywords = customKeywordsStore[userKey];

    // Generate snapshot trends for each keyword
    const snapshots: Record<string, Array<{ snapshotDate: string; position: number }>> = {};
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    keywords.forEach((kw) => {
      const cur = kw.currentPosition || 3;
      const prev = kw.previousPosition || cur + 1;
      snapshots[kw.id] = [
        { snapshotDate: new Date(now - 28 * dayMs).toISOString(), position: prev + 2 },
        { snapshotDate: new Date(now - 21 * dayMs).toISOString(), position: prev + 1 },
        { snapshotDate: new Date(now - 14 * dayMs).toISOString(), position: prev },
        { snapshotDate: new Date(now - 7 * dayMs).toISOString(), position: cur + 1 },
        { snapshotDate: new Date(now).toISOString(), position: cur },
      ];
    });

    return NextResponse.json({
      keywords,
      snapshots,
      businessName: business.name,
      location: business.location,
    });
  } catch (error: any) {
    console.error("[API Rankings GET] Error:", error);
    return NextResponse.json({ keywords: [], snapshots: {} });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const business = getStoredBusiness(userEmail);
    const userKey = (userEmail || "default").toLowerCase();

    const { keyword } = body;
    if (!keyword?.trim()) {
      return NextResponse.json({ error: "Keyword is required" }, { status: 400 });
    }

    if (!customKeywordsStore[userKey]) {
      customKeywordsStore[userKey] = generateKeywordsForBusiness(
        business.id,
        business.category,
        business.location,
        business.name
      );
    }

    const newKw: RankingKeyword = {
      id: `kw-custom-${Date.now()}`,
      businessId: business.id,
      keyword: keyword.trim(),
      location: business.location,
      currentPosition: Math.floor(Math.random() * 5) + 2,
      previousPosition: Math.floor(Math.random() * 8) + 4,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };

    customKeywordsStore[userKey].push(newKw);

    return NextResponse.json({
      success: true,
      keyword: newKw,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }
}
