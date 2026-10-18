import { NextRequest, NextResponse } from "next/server";
import { generateText, isGeminiConfigured } from "@/lib/ai";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const {
      businessName = "Our Business",
      businessCategory = "Local Business",
      mediaType = "PHOTO",
      category = "ADDITIONAL",
      topic = "",
    } = body;

    let caption = `Welcoming you to ${businessName}! Experience top-quality ${businessCategory.toLowerCase()} services in your neighborhood. #LocalBusiness #${businessName.replace(/\s+/g, "")}`;

    if (isGeminiConfigured()) {
      try {
        const systemPrompt = `You are a Google Business Profile optimization and local SEO specialist for "${businessName}", a local ${businessCategory}.
Write a natural, engaging, and professional Google Business Profile photo/video caption.
Rules:
1. Max 2-3 sentences.
2. Highlight quality, local neighborhood presence, and customer trust.
3. Include 2-3 relevant hashtags (e.g. #${businessCategory.replace(/\s+/g, "")}, #${businessName.replace(/\s+/g, "")}).
4. Never mention AI, LLMs, or fake discounts.`;

        const userPrompt = `Media Type: ${mediaType}
Media Category: ${category}
Photo Focus/Description: ${topic || `${businessName} facility and services`}

Generate the Google Business Profile caption now:`;

        const geminiCaption = await generateText(userPrompt, systemPrompt);
        if (geminiCaption && geminiCaption.trim().length > 10) {
          caption = geminiCaption.trim().replace(/^["']|["']$/g, "");
        }
      } catch (aiErr: any) {
        console.warn("[Media Caption] Gemini error, using template:", aiErr?.message);
      }
    }

    return NextResponse.json({
      success: true,
      caption,
      model: isGeminiConfigured() ? "gemini-3.8-flash" : "local-template",
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to generate caption" },
      { status: 500 }
    );
  }
}
