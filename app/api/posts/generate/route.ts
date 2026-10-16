/**
 * POST /api/posts/generate
 * Generates a Google Business Profile post using AI.
 */

import { NextRequest, NextResponse } from "next/server";
import { generatePost, getDemoPost } from "@/lib/ai/post-generator";
import { isGeminiConfigured } from "@/lib/ai";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      businessName,
      businessCategory,
      location,
      postType,
      topic,
      tone,
      language,
      cta,
    } = body;

    if (!businessName || !topic) {
      return NextResponse.json(
        { error: "Missing required fields: businessName, topic" },
        { status: 400 }
      );
    }

    const aiReady = isGeminiConfigured();
    let post;
    let isDemo = false;

    if (aiReady) {
      try {
        post = await generatePost({
          businessName,
          businessCategory: businessCategory ?? "Business",
          location: location ?? "",
          postType: postType ?? "UPDATE",
          topic,
          tone: tone ?? "professional",
          language: language ?? "English",
          cta: cta ?? "Learn More",
        });
        isDemo = false;
      } catch (err) {
        console.warn("[posts/generate] Gemini failed, falling back to demo post:", err);
        post = getDemoPost(topic);
        isDemo = true;
      }
    } else {
      await new Promise((r) => setTimeout(r, 1000));
      post = getDemoPost(topic);
      isDemo = true;
    }

    return NextResponse.json({ post, isDemo });
  } catch (error) {
    console.error("[posts/generate] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate post. Please try again." },
      { status: 500 }
    );
  }
}
