/**
 * AI Google Business Profile Post Generator
 */

import { getOpenAIClient, isOpenAIConfigured } from "./openai";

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
  if (isOpenAIConfigured()) {
    try {
      const client = getOpenAIClient();

      const systemPrompt = `You are a social media and Google Business Profile post copywriter.
Create engaging, professional posts for local businesses.
Return a JSON object with: title (max 60 chars), body (max 300 chars), imagePrompt (commercial photo prompt for the post).
No markdown fences around the JSON, just raw JSON.`;

      const userPrompt = `Business: ${input.businessName} (${input.businessCategory}) in ${input.location}
Post Type: ${input.postType}
Topic: ${input.topic}
Tone: ${input.tone}
Language: ${input.language}
CTA: ${input.cta}

Create a compelling Google Business Profile post.`;

      const response = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 400,
        temperature: 0.8,
        response_format: { type: "json_object" },
      });

      const raw = response.choices[0]?.message?.content ?? "{}";
      return JSON.parse(raw) as GeneratedPost;
    } catch (err: any) {
      console.error("[AI Post Generator] OpenAI error:", err);
      throw new Error(`OpenAI generation failed: ${err?.message || "Unknown error"}`);
    }
  }

  throw new Error("OPENAI_API_KEY is not configured. Please configure your OpenAI API key.");
}

export function getDemoPost(
  topic: string,
  businessName: string = "Radha Krishna Marketing LTD",
  location: string = "Rajkot, Gujarat"
): GeneratedPost {
  return {
    title: `${topic} — ${businessName}`,
    body: `Visit ${businessName} in ${location} for expert healthcare and physiotherapy care. Our qualified specialists are committed to your recovery, pain relief, and overall physical wellness. Consult with our team today and take the first step towards active, pain-free living!`,
    imagePrompt: `Professional healthcare physiotherapy clinic photo, ${topic}, modern medical rehabilitation center in Rajkot, ambient clean lighting, commercial healthcare photography`,
  };
}
