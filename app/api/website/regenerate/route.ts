import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateWebsiteContent } from "@/lib/ai/website-generator";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { slug } = await request.json();
    if (!slug) {
      return NextResponse.json({ error: "Slug is required" }, { status: 400 });
    }

    const page = await prisma.websitePage.findUnique({
      where: { slug },
      include: { business: true },
    });

    if (!page) {
      return NextResponse.json({ error: "Website page not found" }, { status: 404 });
    }

    const business = page.business;

    // Regenerate content via Gemini
    const gen = await generateWebsiteContent({
      businessName: business.name,
      category: business.category,
      location: business.location || business.address || "Ahmedabad, Gujarat",
      description: `Premier ${business.category} offering top-tier services in ${business.location || "Ahmedabad"}.`,
      services: [
        "Local SEO & Google Maps Ranking",
        "Google Business Profile Management",
        "WhatsApp Cloud CRM & Automation",
        "High-Converting Web Design",
      ],
      phone: business.phone || "+91 98250 12345",
      email: business.email || "info@business.com",
      rating: business.rating || 4.9,
      reviewCount: business.reviewCount || 28,
    });

    const updated = await prisma.websitePage.update({
      where: { slug },
      data: {
        content: gen.content as any,
        seoTitle: gen.content.seo?.title || `${business.name} | Local Business`,
        seoDescription: gen.content.seo?.description || `Welcome to ${business.name}`,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      content: gen.content,
      isDemo: gen.isDemo,
      message: "Website copy regenerated with Gemini AI!",
    });
  } catch (err: any) {
    console.error("[Website Regenerate] Error:", err);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
