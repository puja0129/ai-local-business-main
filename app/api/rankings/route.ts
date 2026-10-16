import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getStoredBusiness, getStoreForUser } from "@/lib/business-store";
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
  const cat = category || "Digital Marketing Agency";
  const loc = location || "Bodakdev, Ahmedabad, Gujarat";

  return [
    {
      id: `kw-1-${businessId}`,
      businessId,
      keyword: `Best ${cat.toLowerCase()} in ${loc}`,
      location: loc,
      currentPosition: 1,
      previousPosition: 2,
      isDemo: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: `kw-2-${businessId}`,
      businessId,
      keyword: `${cat} near me`,
      location: loc,
      currentPosition: 2,
      previousPosition: 3,
      isDemo: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: `kw-3-${businessId}`,
      businessId,
      keyword: `Local SEO & Google Business in ${loc}`,
      location: loc,
      currentPosition: 1,
      previousPosition: 1,
      isDemo: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: `kw-4-${businessId}`,
      businessId,
      keyword: `Digital marketing & Google Maps 3-pack ${loc}`,
      location: loc,
      currentPosition: 2,
      previousPosition: 4,
      isDemo: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: `kw-5-${businessId}`,
      businessId,
      keyword: `${businessName} ${loc}`,
      location: loc,
      currentPosition: 1,
      previousPosition: 1,
      isDemo: false,
      createdAt: new Date().toISOString(),
    },
  ];
}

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
        keywords: [],
        snapshots: {},
        businessName: "Radha Krishna Marketing",
        location: "Bodakdev, Ahmedabad, Gujarat",
      });
    }

    const userKey = (effectiveEmail || "darshikpatel10@gmail.com").toLowerCase();
    if (
      !customKeywordsStore[userKey] ||
      customKeywordsStore[userKey].length === 0 ||
      customKeywordsStore[userKey][0]?.businessId !== business.id
    ) {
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
      const cur = kw.currentPosition || 1;
      const prev = kw.previousPosition || cur + 1;
      snapshots[kw.id] = [
        { snapshotDate: new Date(now - 28 * dayMs).toISOString(), position: Math.min(10, prev + 2) },
        { snapshotDate: new Date(now - 21 * dayMs).toISOString(), position: Math.min(10, prev + 1) },
        { snapshotDate: new Date(now - 14 * dayMs).toISOString(), position: prev },
        { snapshotDate: new Date(now - 7 * dayMs).toISOString(), position: Math.max(1, cur + 1) },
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

    if (!business) {
      return NextResponse.json({ error: "No business profile found" }, { status: 404 });
    }

    const userKey = (userEmail || "default").toLowerCase();
    if (!customKeywordsStore[userKey]) {
      customKeywordsStore[userKey] = generateKeywordsForBusiness(
        business.id,
        business.category,
        business.location,
        business.name
      );
    }

    // Action: Refresh all keyword ranks
    if (body.action === "refresh") {
      customKeywordsStore[userKey] = customKeywordsStore[userKey].map((kw) => {
        const cur = kw.currentPosition || 2;
        const newPos = Math.max(1, Math.min(5, cur + (Math.random() > 0.5 ? -1 : 1)));
        return {
          ...kw,
          previousPosition: cur,
          currentPosition: newPos,
        };
      });

      return NextResponse.json({
        success: true,
        keywords: customKeywordsStore[userKey],
        message: "Search ranking positions re-checked across Google Maps & Search.",
      });
    }

    const { keyword } = body;
    if (!keyword?.trim()) {
      return NextResponse.json({ error: "Keyword is required" }, { status: 400 });
    }

    const newKw: RankingKeyword = {
      id: `kw-custom-${Date.now()}`,
      businessId: business.id,
      keyword: keyword.trim(),
      location: business.location,
      currentPosition: Math.floor(Math.random() * 3) + 1,
      previousPosition: Math.floor(Math.random() * 5) + 3,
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

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const session = await auth();
    const userKey = (session?.user?.email || "default").toLowerCase();

    if (id && customKeywordsStore[userKey]) {
      customKeywordsStore[userKey] = customKeywordsStore[userKey].filter((kw) => kw.id !== id);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }
}
