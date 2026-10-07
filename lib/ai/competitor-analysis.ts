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
    } catch (err) {
      console.warn("[AI Competitor Analysis] OpenAI error, fallback:", err);
    }
  }

  // Demo Fallback
  await new Promise((resolve) => setTimeout(resolve, 800));
  return {
    analysis: getDemoCompetitorAnalysis(business, competitors),
    isDemo: true,
  };
}

export function getDemoCompetitorAnalysis(
  business: Business,
  competitors: Competitor[]
): CompetitorAnalysisResult {
  const topComp = competitors[0] || { name: "Glamour Studio", reviewCount: 621, rating: 4.8 };

  return {
    summary: `${topComp.name} currently holds a slight edge in review volume (${topComp.reviewCount} vs your ${business.reviewCount}) and rating (${topComp.rating} vs ${business.rating}). However, your high customer engagement and specialized service menu position you well to capture market share.`,
    strengths: [
      "High consistency in 5-star customer ratings across specialized services",
      "Superior service variety with dedicated bridal and keratin spa offerings",
      "Strong profile completeness with active business phone and website links",
    ],
    weaknesses: [
      `${topComp.name} leads in overall review count by ~190 reviews`,
      "Competitors upload fresh customer photos 2x more frequently each month",
      "Unanswered reviews slightly dampen your search rank velocity vs active competitors",
    ],
    recommendedActions: [
      {
        id: "act-1",
        priority: "high",
        title: "1. Increase review acquisition via WhatsApp",
        description: "Set up automated WhatsApp post-service review requests to close the volume gap with Glamour Studio.",
        actionHref: "/whatsapp",
      },
      {
        id: "act-2",
        priority: "high",
        title: "2. Respond to unanswered reviews",
        description: "Clear your 17 pending review replies to boost Google trust and freshness algorithms.",
        actionHref: "/reviews",
      },
      {
        id: "act-3",
        priority: "medium",
        title: "3. Upload 10+ fresh studio photos",
        description: "Profiles with 200+ photos see a 35% higher Google Maps click-through rate.",
        actionHref: "/media",
      },
      {
        id: "act-4",
        priority: "medium",
        title: "4. Publish weekly Google Business updates",
        description: "Promote seasonal offers and treatments weekly to outperform inactive competitors.",
        actionHref: "/posts",
      },
      {
        id: "act-5",
        priority: "low",
        title: "5. Audit and optimize service descriptions",
        description: "Enhance keyword richness on high-intent terms like 'balayage' and 'bridal makeup'.",
        actionHref: "/profile-score",
      },
    ],
  };
}
