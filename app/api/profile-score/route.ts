import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getStoredBusiness,
  getStoredReviews,
  getStoredMedia,
  getStoredPosts,
  getStoreForUser,
} from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const sessionEmail = session?.user?.email || undefined;
    const userStore = getStoreForUser(sessionEmail);
    const userEmail = sessionEmail || userStore.userEmail || undefined;

    const business = getStoredBusiness(userEmail);
    const reviews = getStoredReviews(userEmail);
    const media = getStoredMedia(userEmail);
    const posts = getStoredPosts(userEmail);

    if (!business) {
      return NextResponse.json({
        total: 0,
        businessName: "No Business Profile Found",
        breakdown: {
          reviews: { score: 0, max: 25 },
          reviewResponses: { score: 0, max: 20 },
          photos: { score: 0, max: 15 },
          businessInfo: { score: 0, max: 25 },
          posts: { score: 0, max: 15 },
        },
        recommendations: [
          {
            id: "connect_profile",
            category: "businessInfo",
            title: "No Google Business Profile Found",
            description: "No authorized Google Business Profile locations were found for this account. Create or verify your business profile on Google Maps.",
            impact: "HIGH",
            actionLabel: "Google Business Profile",
            actionHref: "https://business.google.com",
          },
        ],
      });
    }

    // Dynamic scoring logic
    // 1. Business Info Completeness (Max 25)
    let infoScore = 0;
    if (business.name && business.name !== "Local Business") infoScore += 5;
    if (business.address && business.address.length > 5) infoScore += 5;
    if (business.phone) infoScore += 5;
    if (business.website) infoScore += 5;
    if (business.description && business.description.length > 20) infoScore += 5;

    // 2. Reviews & Ratings (Max 25)
    let reviewsScore = 0;
    if (reviews.length >= 10) reviewsScore += 25;
    else if (reviews.length >= 5) reviewsScore += 18;
    else if (reviews.length >= 1) reviewsScore += 12;
    else reviewsScore += 5;

    // 3. Review Response Rate (Max 20)
    let responseScore = 0;
    if (reviews.length > 0) {
      const replied = reviews.filter((r) => r.isReplied).length;
      const rate = replied / reviews.length;
      responseScore = Math.round(rate * 20);
    } else {
      responseScore = 15; // Neutral if no reviews yet
    }

    // 4. Photos & Media (Max 15)
    let photosScore = 0;
    const photoCount = Math.max(business.photoCount, media.length);
    if (photoCount >= 10) photosScore += 15;
    else if (photoCount >= 3) photosScore += 10;
    else if (photoCount >= 1) photosScore += 6;
    else photosScore += 2;

    // 5. Posts & Activity (Max 15)
    let postsScore = 0;
    if (posts.length >= 3) postsScore += 15;
    else if (posts.length >= 1) postsScore += 10;
    else postsScore += 4;

    const total = Math.min(
      100,
      Math.max(20, infoScore + reviewsScore + responseScore + photosScore + postsScore)
    );

    // Dynamic actionable recommendations based on real business profile
    const recommendations: Array<{
      id: string;
      category: string;
      title: string;
      description: string;
      impact: "HIGH" | "MEDIUM" | "LOW";
      actionLabel: string;
      actionHref: string;
    }> = [];

    const unansweredCount = reviews.filter((r) => !r.isReplied).length;
    if (unansweredCount > 0) {
      recommendations.push({
        id: "rec-reply-reviews",
        category: "Reviews",
        title: `Reply to ${unansweredCount} pending Google reviews`,
        description:
          "Responding promptly to customer reviews improves your Google Local Pack ranking and builds trust with prospective customers.",
        impact: "HIGH",
        actionLabel: "Reply with AI",
        actionHref: "/reviews",
      });
    }

    if (!business.phone) {
      recommendations.push({
        id: "rec-phone",
        category: "Contact Info",
        title: "Add your phone number",
        description:
          "Customers searching on Google Maps are 4x more likely to call when a direct phone number is listed.",
        impact: "HIGH",
        actionLabel: "Update Settings",
        actionHref: "/settings",
      });
    }

    if (!business.website) {
      recommendations.push({
        id: "rec-website",
        category: "Contact Info",
        title: "Add your business website or link",
        description:
          "Linking your official website allows Google to crawl and index your local services faster.",
        impact: "MEDIUM",
        actionLabel: "Update Settings",
        actionHref: "/settings",
      });
    }

    if (photoCount < 3) {
      recommendations.push({
        id: "rec-photos",
        category: "Media",
        title: "Add authentic photos of your business",
        description:
          "Profiles with high-resolution photos receive 42% more requests for directions on Google Maps.",
        impact: "MEDIUM",
        actionLabel: "Upload Media",
        actionHref: "/media",
      });
    }

    if (posts.length === 0) {
      recommendations.push({
        id: "rec-posts",
        category: "Posts",
        title: "Publish your first Google Business Post",
        description:
          "Regular weekly Google posts signal to Google search algorithms that your business is open and actively taking customers.",
        impact: "HIGH",
        actionLabel: "Create Post",
        actionHref: "/posts",
      });
    }

    return NextResponse.json({
      score: {
        total,
        businessId: business.id,
        businessName: business.name,
        breakdown: {
          businessInfo: { score: infoScore, max: 25 },
          reviews: { score: reviewsScore, max: 25 },
          reviewResponses: { score: responseScore, max: 20 },
          photos: { score: photosScore, max: 15 },
          posts: { score: postsScore, max: 15 },
        },
        recommendations,
      },
    });
  } catch (error: any) {
    console.error("[API Profile Score GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to calculate profile score" },
      { status: 500 }
    );
  }
}
