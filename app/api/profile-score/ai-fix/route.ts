import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getStoredBusiness,
  getStoreForUser,
  updateStoredBusiness,
} from "@/lib/business-store";
import { generateText, isGeminiConfigured } from "@/lib/ai";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const sessionEmail = session?.user?.email || undefined;
    const userStore = getStoreForUser(sessionEmail);
    const userEmail = sessionEmail || userStore.userEmail || undefined;

    if (!userEmail) {
      return NextResponse.json(
        { error: "Authentication required to generate description." },
        { status: 401 }
      );
    }

    const business = getStoredBusiness(userEmail);
    if (!business) {
      return NextResponse.json(
        { error: "No active Google Business Profile found." },
        { status: 404 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const customPrompt = body.prompt || "";

    let newDescription = "";

    if (isGeminiConfigured()) {
      try {
        const systemPrompt = `You are an elite Google Business Profile and local SEO optimization expert.
Write an authentic, compelling, and search-optimized business description for Google Maps.
Mandatory Guidelines:
1. Length: 400 to 700 characters (fits Google's 750 character limit perfectly).
2. Clearly highlight: core services offered, neighborhood/city serving area, and customer trust.
3. Natural, professional tone. No keyword stuffing or fake discounts.
4. Include a welcoming call to action at the end.`;

        const userPrompt = `Business Name: ${business.name}
Category: ${business.category}
Location/City: ${business.location || business.address || "Local Area"}
Current Description: ${business.description || "(Empty)"}
Additional Context: ${customPrompt || "Focus on exceptional service and customer satisfaction."}

Generate the optimized Google Business Profile description now:`;

        const generated = await generateText(userPrompt, systemPrompt);
        if (generated && generated.trim().length > 50) {
          newDescription = generated.trim().replace(/^["']|["']$/g, "");
        }
      } catch (err: any) {
        console.warn("[Profile Score AI Fix] Gemini error, fallback:", err?.message);
      }
    }

    if (!newDescription) {
      newDescription = `Welcome to ${business.name}! We are a premier ${business.category.toLowerCase()} serving ${business.location || "our local community"} with top-quality services. Our dedicated team is committed to excellence, reliability, and ensuring every customer receives exceptional care. Contact us today or visit us to learn more!`;
    }

    // Save description to stored business
    const updated = updateStoredBusiness({ description: newDescription }, userEmail);

    return NextResponse.json({
      success: true,
      description: newDescription,
      business: updated,
      message: "AI description generated and applied successfully!",
    });
  } catch (error: any) {
    console.error("[Profile Score AI Fix] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to generate AI description." },
      { status: 500 }
    );
  }
}
