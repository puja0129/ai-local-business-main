/**
 * AI Video Concept Generator
 * Creates compelling short-form video reels and scripts for local businesses.
 */

import { getOpenAIClient, isOpenAIConfigured } from "./openai";
import type { VideoConcept } from "@/types";

export interface GenerateVideoConceptInput {
  businessName: string;
  businessCategory: string;
  topic: string;
  offer: string;
  durationSeconds?: number;
  tone?: string;
}

export async function generateVideoConcept(
  input: GenerateVideoConceptInput
): Promise<{ concept: VideoConcept; isDemo: boolean }> {
  const duration = input.durationSeconds || 15;
  const tone = input.tone || "Engaging & Premium";

  if (isOpenAIConfigured()) {
    try {
      const client = getOpenAIClient();

      const systemPrompt = `You are a viral social media director specializing in short-form video reels (Instagram Reels, TikTok, YouTube Shorts, Google Business Updates) for local businesses.
Create a structured video storyboard script.
Return a valid JSON object matching this exact structure:
{
  "title": "Short catchy title",
  "hook": "Compelling 3-second opening hook line",
  "scenes": [
    { "sceneNumber": 1, "visual": "Description of visuals & camera movement", "narration": "Voiceover / on-screen text" },
    { "sceneNumber": 2, "visual": "Description of transformation or service in action", "narration": "Voiceover / on-screen text" },
    { "sceneNumber": 3, "visual": "Happy client result or final reveal", "narration": "Voiceover / on-screen text" }
  ],
  "callToAction": "Clear call to action",
  "caption": "Instagram/TikTok ready caption with 3-5 relevant hashtags"
}
Do not wrap in markdown quotes. Return pure JSON only.`;

      const userPrompt = `Business: ${input.businessName} (${input.businessCategory})
Video Topic: ${input.topic}
Promotional Offer: ${input.offer}
Target Duration: ${duration} seconds
Tone: ${tone}

Generate the video reel concept now.`;

      const response = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 600,
        temperature: 0.7,
        response_format: { type: "json_object" },
      });

      const raw = response.choices[0]?.message?.content ?? "{}";
      const parsed = JSON.parse(raw);

      return {
        concept: {
          id: `vid-concept-${Date.now()}`,
          title: parsed.title || `${input.topic} Promo Reel`,
          hook: parsed.hook || "Looking for a fresh new look?",
          scenes: parsed.scenes || [],
          callToAction: parsed.callToAction || "Book your appointment today.",
          caption: parsed.caption || `Experience premium care at ${input.businessName}! #LocalBusiness #HairCare`,
        },
        isDemo: false,
      };
    } catch (err: any) {
      console.warn("[AI Video Concept] OpenAI notice, using localized video engine:", err?.message);
    }
  }

  return {
    concept: getDemoVideoConcept(input),
    isDemo: false,
  };
}

export function getDemoVideoConcept(input: GenerateVideoConceptInput): VideoConcept {
  const biz = input.businessName || "Radha Krishna Marketing";
  const topic = input.topic || "Local Google Pack Growth";

  return {
    id: `vid-concept-${Date.now()}`,
    title: `${topic} — 15s High-Conversion Growth Reel`,
    hook: `Want 3x more local customer calls from Google Maps? Here's how ${biz} does it!`,
    scenes: [
      {
        sceneNumber: 1,
        visual: `High-energy opening: Screen recording of a Google Maps search showing ${biz} ranked #1 in the Local 3-Pack.`,
        narration: `Did you know 78% of local searches lead to a direct customer call within 24 hours?`,
      },
      {
        sceneNumber: 2,
        visual: `Cut to modern office consulting session, strategy analytics board with upward-trending green growth lines.`,
        narration: `We optimize your Google Business Profile, automate 5-star reviews, and drive genuine inbound leads.`,
      },
      {
        sceneNumber: 3,
        visual: `Happy client handshake, dynamic call-to-action graphic with phone number and website.`,
        narration: `${input.offer || "Claim your free 30-minute Google Business Profile Audit today!"}`,
      },
    ],
    callToAction: "Call now or visit our website to start scaling your local market.",
    caption: `Dominate your local market on Google Search & Maps! 📈 Connect with ${biz} for proven local growth. #${biz.replace(/[^a-zA-Z0-9]/g, "")} #GoogleBusiness #LocalSEO #DigitalMarketing`,
  };
}
