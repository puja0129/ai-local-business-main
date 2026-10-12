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
      console.error("[AI Video Concept] OpenAI error:", err);
      throw new Error(`OpenAI video concept generation failed: ${err?.message || "Unknown error"}`);
    }
  }

  throw new Error("OPENAI_API_KEY is not configured for AI video concept generation.");
}

export function getDemoVideoConcept(input: GenerateVideoConceptInput): VideoConcept {
  return {
    id: `vid-concept-${Date.now()}`,
    title: `${input.topic} — 15s Salon Transformation Reel`,
    hook: "Tired of dull, frizzy hair? Watch this complete transformation in 3... 2... 1!",
    scenes: [
      {
        sceneNumber: 1,
        visual: "Quick cut of client entering ABC Salon, welcoming warm lighting and friendly greeting.",
        narration: "Your hair deserves the royal treatment at ABC Salon Kensington.",
      },
      {
        sceneNumber: 2,
        visual: "Close-up macro shots of precision styling, gloss treatment application, and steam therapy.",
        narration: "Our master stylists create personalized treatments tailored just for your hair texture.",
      },
      {
        sceneNumber: 3,
        visual: "Dramatic slow-motion hair flip reveal with glossy, bouncy, mirror-like shine.",
        narration: "Healthy, luminous hair that lasts for weeks!",
      },
    ],
    callToAction: `${input.offer || "Book this week for 20% off your first visit!"} Link in bio or WhatsApp us today.`,
    caption: `✨ Transformation Tuesday at ABC Salon! Ready for your best hair day ever? ${input.offer ? `Claim: ${input.offer}` : "Slots filling fast!"} 📍 Kensington, London\n\n#HairGoals #ABCSalonLondon #LondonSalon #BalayageLondon #KeratinTreatment`,
  };
}
