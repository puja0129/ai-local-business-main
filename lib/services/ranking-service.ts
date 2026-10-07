/**
 * Local Ranking Provider Abstraction
 * Allows pluggable local SEO ranking data providers.
 */

import type { RankingKeyword, RankingSnapshot } from "@/types";
import { DEMO_KEYWORDS, DEMO_RANKING_SNAPSHOTS } from "@/lib/demo-data";

export interface RankingProvider {
  name: string;
  isDemo: boolean;
  getKeywords(businessId: string): Promise<RankingKeyword[]>;
  getSnapshots(keywordId: string): Promise<RankingSnapshot[]>;
  addKeyword(businessId: string, keyword: string, location?: string): Promise<RankingKeyword>;
}

export class DemoRankingProvider implements RankingProvider {
  name = "DemoRankingProvider";
  isDemo = true;

  async getKeywords(_businessId: string): Promise<RankingKeyword[]> {
    return DEMO_KEYWORDS;
  }

  async getSnapshots(keywordId: string): Promise<RankingSnapshot[]> {
    return DEMO_RANKING_SNAPSHOTS[keywordId] || [];
  }

  async addKeyword(businessId: string, keyword: string, location: string = "London, UK"): Promise<RankingKeyword> {
    const position = Math.floor(Math.random() * 12) + 2;
    const previous = position + Math.floor(Math.random() * 5) - 2;

    return {
      id: `kw-${Date.now()}`,
      businessId,
      keyword,
      location,
      currentPosition: position,
      previousPosition: Math.max(1, previous),
      isDemo: true,
      createdAt: new Date().toISOString(),
    };
  }
}

export class RealRankingProvider implements RankingProvider {
  name = "RealRankingProvider (Future Production Integration)";
  isDemo = false;

  async getKeywords(_businessId: string): Promise<RankingKeyword[]> {
    throw new Error("Real local search ranking provider not configured. Configure provider credentials.");
  }

  async getSnapshots(_keywordId: string): Promise<RankingSnapshot[]> {
    throw new Error("Real ranking snapshot API not configured.");
  }

  async addKeyword(_businessId: string, _keyword: string, _location?: string): Promise<RankingKeyword> {
    throw new Error("Real ranking keyword registration not configured.");
  }
}

export function getRankingProvider(): RankingProvider {
  if (process.env.DEMO_MODE === "false" && process.env.RANKING_PROVIDER_API_KEY) {
    return new RealRankingProvider();
  }
  return new DemoRankingProvider();
}
