import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBusinessBySlug } from "@/lib/business-store";
import { ReviewFunnelClient } from "./review-funnel-client";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ src?: string; c?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const business = getBusinessBySlug(resolvedParams.slug);
  const bizName = business?.name || "Business Review";

  return {
    title: `Review ${bizName} on Google`,
    description: `Leave a verified customer review for ${bizName}. Share your experience and post directly on Google.`,
    openGraph: {
      title: `Review ${bizName} on Google`,
      description: `Share your thoughts about ${bizName}.`,
    },
  };
}

export default async function ReviewPage({ params, searchParams }: PageProps) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;

  const business = getBusinessBySlug(resolvedParams.slug);

  if (!business) {
    notFound();
  }

  return (
    <ReviewFunnelClient
      business={{
        id: business.id,
        name: business.name,
        category: business.category,
        location: business.location,
        address: business.address,
        rating: business.rating,
        reviewCount: business.reviewCount,
        slug: business.slug || resolvedParams.slug,
        googlePlaceId: business.googlePlaceId || business.placeId || "ChIJ7894981048102948",
        reviewLink:
          business.reviewLink ||
          `https://search.google.com/local/writereview?placeid=${business.googlePlaceId || business.placeId || "ChIJ7894981048102948"}`,
        quickTags:
          business.quickTags && business.quickTags.length > 0
            ? business.quickTags
            : ["Friendly staff", "Fast service", "Clean", "Good price"],
      }}
      source={resolvedSearchParams.src || "link"}
      requestId={resolvedSearchParams.c}
    />
  );
}
