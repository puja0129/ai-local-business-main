/**
 * AI Google Business Profile Post Generator
 */

import { generateText, isGeminiConfigured } from "../ai";

export interface GeneratePostInput {
  businessName: string;
  businessCategory: string;
  location: string;
  postType: "UPDATE" | "OFFER" | "EVENT";
  topic: string;
  tone: string;
  language: string;
  cta: string;
}

export interface GeneratedPost {
  title: string;
  body: string;
  imagePrompt: string;
}

export async function generatePost(
  input: GeneratePostInput
): Promise<GeneratedPost> {
  if (isGeminiConfigured()) {
    try {
      const systemPrompt = `You are a social media and Google Business Profile post copywriter.
Create engaging, high-conversion posts for local businesses.
Return a valid JSON object with exactly these fields:
- "title": (max 60 chars)
- "body": (engaging caption, max 300 chars)
- "imagePrompt": (commercial photograph prompt for the post)
Return raw JSON only, no markdown explanation.`;

      const userPrompt = `Business: ${input.businessName} (${input.businessCategory}) in ${input.location}
Post Type: ${input.postType}
Topic: ${input.topic}
Tone: ${input.tone}
Language: ${input.language}
CTA: ${input.cta}

Generate the post JSON now:`;

      const raw = await generateText(userPrompt, systemPrompt);
      const cleanJson = raw
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();
      const parsed = JSON.parse(cleanJson) as GeneratedPost;
      if (parsed.title && parsed.body) {
        return parsed;
      }
    } catch (err: any) {
      console.warn("[AI Post Generator] Gemini error, falling back to local engine:", err?.message);
    }
  }

  return getDemoPost(input.topic, input.businessName, input.location);
}

export function getDemoPost(
  topic: string,
  businessName: string = "Our Business",
  location: string = "our city"
): GeneratedPost {
  return {
    title: `${topic} — ${businessName}`,
    body: `Visit ${businessName} in ${location} for top quality service. Our team is committed to delivering exceptional care and customer satisfaction. Contact us or visit our profile today to learn more!`,
    imagePrompt: `Professional storefront photo, ${topic}, modern commercial establishment, clean lighting, commercial photography`,
  };
}
