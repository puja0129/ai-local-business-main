/**
 * AI Competitor Analysis Service
 */

import { getOpenAIClient, isOpenAIConfigured } from "./openai";
import type { Competitor, CompetitorAnalysisResult, Business } from "@/types";

export async function analyzeCompetitors(
  business: Business,
  competitors: Competitor[]
): Promise<{ analysis: CompetitorAnalysisResult; isDemo: boolean }> {
  if (isOpenAIConfigured()) {
    try {
      const client = getOpenAIClient();

      const systemPrompt = `You are a Local SEO and Business Strategy expert.
Compare a primary local business against its local competitors based on rating, review count, photo count, and recent activity levels.
Return a valid JSON object matching this structure:
{
  "summary": "2-3 sentence strategic executive summary highlighting where the primary business stands vs competitors.",
  "strengths": ["Strength 1", "Strength 2"],
  "weaknesses": ["Vulnerability/Opportunity 1", "Opportunity 2"],
  "recommendedActions": [
    {
      "id": "act-1",
      "priority": "high",
      "title": "Clear action title",
      "description": "Specific rationale and execution advice",
      "actionHref": "/reviews"
    }
  ]
}
Ensure exactly 4-5 recommendedActions prioritized as 'high', 'medium', 'low'.
Allowed actionHref values: '/reviews', '/media', '/posts', '/profile-score', '/whatsapp'. Pure JSON only.`;

      const userPrompt = `Primary Business:
Name: ${business.name}
Category: ${business.category}
Location: ${business.location}
Rating: ${business.rating}/5
Review Count: ${business.reviewCount}
Photo Count: ${business.photoCount}

Competitor Listings:
${competitors
  .map(
    (c) =>
      `- ${c.name} (${c.location}): Rating ${c.rating || "N/A"}, Reviews: ${c.reviewCount || "N/A"}, Photos: ${c.photoCount || "N/A"}, Activity: ${c.activityLevel || "medium"}`
  )
  .join("\n")}

Provide comprehensive competitor benchmarking and high-impact actions.`;

      const response = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 700,
        temperature: 0.7,
        response_format: { type: "json_object" },
      });

      const raw = response.choices[0]?.message?.content ?? "{}";
      const parsed = JSON.parse(raw) as CompetitorAnalysisResult;

      return {
        analysis: parsed,
        isDemo: false,
      };
    } catch (err: any) {
      console.warn("[AI Competitor Analysis] OpenAI notice, using localized analysis engine:", err?.message);
    }
  }

  // Graceful fallback to smart localized competitor benchmarking
  return {
    analysis: getDemoCompetitorAnalysis(business, competitors),
    isDemo: true,
  };
}

export function getDemoCompetitorAnalysis(
  business: Business,
  competitors: Competitor[]
): CompetitorAnalysisResult {
  const topComp = competitors[0] || {
    name: "Apex Digital Media",
    reviewCount: 45,
    rating: 4.8,
  };

  const bizName = business.name || "Your Business";
  const cat = business.category || "Local Business";
  const loc = business.location || "Rajkot, Gujarat";
  const isNewProfile = (business.reviewCount || 0) === 0;

  return {
    summary: isNewProfile
      ? `${bizName} is a newly verified ${cat} in ${loc}. While established competitors like ${topComp.name} have existing Google reviews (${topComp.reviewCount} reviews, ${topComp.rating}★), your verified profile, dedicated WhatsApp integration, and modern service offerings give you high agility to rapidly capture top 3 Map Pack rankings.`
      : `${topComp.name} currently holds an active position in ${loc} (${topComp.reviewCount} reviews vs your ${business.reviewCount || 0}). However, ${bizName}'s strong local presence and direct customer engagement provide a powerful foundation to dominate local Google search.`,
    strengths: [
      `Officially verified Google Business Profile active in ${loc}`,
      `Clear, focused ${cat} category positioning on Google Search & Maps`,
      `Integrated WhatsApp CRM readiness for zero-friction client inquiry response`,
    ],
    weaknesses: [
      isNewProfile
        ? `Competitors hold early review volume advantage (${topComp.name}: ${topComp.reviewCount} reviews vs 0)`
        : `${topComp.name} leads in review volume by ${Math.max(10, (topComp.reviewCount || 0) - (business.reviewCount || 0))} reviews`,
      "Top competitors post weekly promotional Google updates to maintain ranking freshness",
      "Opportunity to add high-resolution storefront and office media to build instant trust",
    ],
    recommendedActions: [
      {
        id: "act-1",
        priority: "high",
        title: "1. Launch WhatsApp Review Booster",
        description: `Automate 5-star Google review invitations via WhatsApp CRM to quickly build your first 20-30 authentic client reviews in ${loc}.`,
        actionHref: "/whatsapp",
      },
      {
        id: "act-2",
        priority: "high",
        title: "2. Publish Weekly Google Business Offers",
        description: `Post localized offers and updates on Google Search & Maps to signal high business activity to Google's ranking algorithm.`,
        actionHref: "/posts",
      },
      {
        id: "act-3",
        priority: "medium",
        title: "3. Upload High-Quality Storefront & Office Photos",
        description: "Businesses with 10+ authentic photos receive up to 42% more direction requests on Google Maps.",
        actionHref: "/media",
      },
      {
        id: "act-4",
        priority: "medium",
        title: "4. Complete Profile Optimization Score",
        description: `Ensure business hours, primary category (${cat}), phone number, and service areas are 100% completed.`,
        actionHref: "/profile-score",
      },
      {
        id: "act-5",
        priority: "low",
        title: "5. Setup AI Auto-Pilot for Incoming Reviews",
        description: "Respond to every future review within minutes to maximize customer retention and Google ranking velocity.",
        actionHref: "/automations",
      },
    ],
  };
}
