import { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getStoredBusiness } from "@/lib/business-store";
import { generateWebsiteContent } from "@/lib/ai/website-generator";
import { SiteClientView } from "./site-client-view";

interface PageProps {
  params: {
    slug: string;
  };
}

export const dynamic = "force-dynamic";

async function getOrCreateWebsite(slug: string) {
  // First look up in DB
  let websitePage = null;
  try {
    websitePage = await prisma.websitePage.findUnique({
      where: { slug },
      include: { business: true },
    });
  } catch (e) {
    console.warn("[Site Slug] Prisma findUnique skipped:", e);
  }

  if (websitePage) {
    return {
      website: websitePage,
      business: websitePage.business,
      content: websitePage.content as any,
    };
  }

  // If not found in DB, find matching business by name slug
  let allBusinesses: any[] = [];
  try {
    allBusinesses = await prisma.business.findMany();
  } catch (e) {}

  let matchedBusiness = allBusinesses.find(
    (b) =>
      b.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") === slug
  );

  if (!matchedBusiness) {
    const fallbackBiz = getStoredBusiness();
    if (fallbackBiz) {
      matchedBusiness = fallbackBiz as any;
    }
  }

  if (!matchedBusiness) {
    const slugName = slug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    matchedBusiness = {
      id: `biz-${slug}`,
      name: slugName,
      category: "Local Business",
      location: "Local Area",
      address: "Local Area",
      phone: "+91 98250 12345",
      website: `https://${slug}.com`,
      rating: 4.9,
      reviewCount: 38,
    } as any;
  }

  // Generate initial Gemini website
  const gen = await generateWebsiteContent({
    businessName: matchedBusiness.name,
    category: matchedBusiness.category,
    location: matchedBusiness.location || matchedBusiness.address || "Ahmedabad, Gujarat",
    description: `Leading ${matchedBusiness.category} in ${matchedBusiness.location || "Ahmedabad"}.`,
    services: [
      "Local SEO & Google Maps Ranking",
      "Google Business Profile Management",
      "WhatsApp Cloud CRM & Automation",
      "High-Converting Web Design",
    ],
    phone: matchedBusiness.phone || "+91 98250 12345",
    email: matchedBusiness.email || "info@business.com",
    rating: matchedBusiness.rating || 4.9,
    reviewCount: matchedBusiness.reviewCount || 28,
  });

  const schemaJson = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: matchedBusiness.name,
    image: "https://images.unsplash.com/photo-1497366216548-37526070297c",
    telephone: matchedBusiness.phone || "+91 98250 12345",
    email: matchedBusiness.email || "info@business.com",
    address: {
      "@type": "PostalAddress",
      streetAddress: matchedBusiness.address || "S.G. Highway",
      addressLocality: "Ahmedabad",
      addressRegion: "Gujarat",
      postalCode: "380054",
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 23.033863,
      longitude: 72.50766,
    },
    url: `https://ai-local-business.vercel.app/site/${slug}`,
    priceRange: "₹₹",
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: matchedBusiness.rating || 4.9,
      reviewCount: matchedBusiness.reviewCount || 28,
    },
  };

  try {
    websitePage = await prisma.websitePage.create({
      data: {
        businessId: matchedBusiness.id,
        slug,
        title: `${matchedBusiness.name} — Official Website`,
        content: gen.content as any,
        seoTitle: gen.content.seo?.title || `${matchedBusiness.name} | Local Business`,
        seoDescription: gen.content.seo?.description || `Welcome to ${matchedBusiness.name}`,
        schemaJson: schemaJson as any,
        isPublished: true,
      },
      include: { business: true },
    });
  } catch (err) {
    console.warn("[Site Slug] DB save fallback:", err);
  }

  return {
    website: websitePage || {
      id: "temp",
      slug,
      title: `${matchedBusiness.name} — Official Website`,
      seoTitle: gen.content.seo?.title,
      seoDescription: gen.content.seo?.description,
      schemaJson,
    },
    business: matchedBusiness,
    content: gen.content,
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const data = await getOrCreateWebsite(params.slug);
  if (!data) return { title: "Local Business Website" };

  const { content, business } = data;
  const title = content?.seo?.title || `${business.name} — Premier ${business.category}`;
  const description =
    content?.seo?.description ||
    `Official local website for ${business.name} in ${business.location}. Hours, services, reviews, and instant WhatsApp booking.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      locale: "en_US",
    },
    alternates: {
      canonical: `/site/${params.slug}`,
    },
  };
}

export default async function LocalWebsitePage({ params }: PageProps) {
  const data = await getOrCreateWebsite(params.slug);
  if (!data) notFound();

  const { business, content, website } = data;
  const schemaJson = (website as any).schemaJson || {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    telephone: business.phone,
    address: business.address || business.location,
    url: `https://ai-local-business.vercel.app/site/${params.slug}`,
  };

  return (
    <>
      {/* JSON-LD LocalBusiness Schema for SEO Rich Snippets */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaJson) }}
      />
      <SiteClientView
        slug={params.slug}
        business={business}
        content={content}
      />
    </>
  );
}
