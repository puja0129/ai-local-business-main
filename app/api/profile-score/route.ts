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
        checklist: [],
        breakdown: {
          businessInfo: { score: 0, max: 25 },
          reviews: { score: 0, max: 25 },
          reviewResponses: { score: 0, max: 20 },
          photos: { score: 0, max: 15 },
          posts: { score: 0, max: 15 },
        },
        recommendations: [
          {
            id: "connect_profile",
            category: "businessInfo",
            title: "No Google Business Profile Found",
            description:
              "No authorized Google Business Profile locations were found for this account. Create or verify your business profile on Google Maps.",
            impact: "HIGH",
            actionLabel: "Google Business Profile",
            actionHref: "https://business.google.com",
          },
        ],
      });
    }

    // 10 Real Profile Fields (10 points each, 100 max)
    // 1. Description (>= 50 chars)
    const hasDescription = !!(business.description && business.description.trim().length >= 50);
    const descScore = hasDescription ? 10 : business.description && business.description.trim().length > 10 ? 5 : 0;

    // 2. Categories
    const hasCategory = !!(business.category && business.category !== "Local Business");
    const categoryScore = hasCategory ? 10 : 4;

    // 3. Hours
    const hasHours = !!(
      business.regularHours &&
      (Array.isArray(business.regularHours) ? business.regularHours.length > 0 : true)
    );
    const hoursScore = hasHours ? 10 : 0;

    // 4. Phone
    const hasPhone = !!(business.phone && business.phone.trim().length >= 6);
    const phoneScore = hasPhone ? 10 : 0;

    // 5. Website
    const hasWebsite = !!(business.website || business.reviewLink);
    const websiteScore = hasWebsite ? 10 : 0;

    // 6. Photos (>= 5 photos)
    const photoCount = Math.max(business.photoCount || 0, media.length);
    const photosScore = photoCount >= 5 ? 10 : Math.min(10, photoCount * 2);
    const hasPhotos = photoCount >= 5;

    // 7. Review Count (>= 10 reviews)
    const reviewCount = Math.max(business.reviewCount || 0, reviews.length);
    const reviewCountScore = reviewCount >= 10 ? 10 : Math.min(10, reviewCount);
    const hasReviewCount = reviewCount >= 10;

    // 8. Avg Rating (>= 4.0 stars)
    const rating = business.rating || (reviews.length > 0 ? reviews.reduce((a, b) => a + b.rating, 0) / reviews.length : 0);
    let ratingScore = 0;
    if (rating >= 4.5) ratingScore = 10;
    else if (rating >= 4.0) ratingScore = 8;
    else if (rating >= 3.0) ratingScore = 5;
    else if (rating > 0) ratingScore = 2;
    const hasGoodRating = rating >= 4.0;

    // 9. Reply Rate (>= 80%)
    const repliedCount = reviews.filter((r) => r.isReplied).length;
    const replyRate = reviews.length > 0 ? (repliedCount / reviews.length) * 100 : 100;
    let replyRateScore = 0;
    if (replyRate >= 80) replyRateScore = 10;
    else if (replyRate >= 50) replyRateScore = 6;
    else if (replyRate > 0) replyRateScore = 3;
    const hasGoodReplyRate = replyRate >= 80;

    // 10. Posts in last 30 days (>= 2 posts)
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const postsLast30Days = posts.filter(
      (p) => new Date(p.createdAt || p.publishedAt || 0).getTime() >= thirtyDaysAgo
    ).length;
    const postsScore = postsLast30Days >= 2 ? 10 : postsLast30Days === 1 ? 5 : 0;
    const hasRecentPosts = postsLast30Days >= 2;

    const total = Math.min(
      100,
      Math.max(
        0,
        descScore +
          categoryScore +
          hoursScore +
          phoneScore +
          websiteScore +
          photosScore +
          reviewCountScore +
          ratingScore +
          replyRateScore +
          postsScore
      )
    );

    // 10-Item Fix Checklist
    const checklist = [
      {
        key: "description",
        label: "Business Description (750 chars max)",
        score: descScore,
        maxScore: 10,
        isComplete: hasDescription,
        value: business.description ? `${business.description.slice(0, 70)}...` : "Missing description",
        fixLabel: "AI Fix with Gemini",
        fixHref: "#ai-fix-description",
        aiFixable: true,
      },
      {
        key: "categories",
        label: "Primary & Secondary Categories",
        score: categoryScore,
        maxScore: 10,
        isComplete: hasCategory,
        value: business.category || "General",
        fixLabel: "Edit Category",
        fixHref: "/settings",
        aiFixable: false,
      },
      {
        key: "hours",
        label: "Operating & Holiday Hours",
        score: hoursScore,
        maxScore: 10,
        isComplete: hasHours,
        value: hasHours ? "Regular hours configured" : "Hours not specified",
        fixLabel: "Set Hours",
        fixHref: "/settings",
        aiFixable: false,
      },
      {
        key: "phone",
        label: "Direct Phone Number",
        score: phoneScore,
        maxScore: 10,
        isComplete: hasPhone,
        value: business.phone || "Missing phone number",
        fixLabel: "Add Phone",
        fixHref: "/settings",
        aiFixable: false,
      },
      {
        key: "website",
        label: "Website / Review Link",
        score: websiteScore,
        maxScore: 10,
        isComplete: hasWebsite,
        value: business.website || business.reviewLink || "Missing website URL",
        fixLabel: "Add Website",
        fixHref: "/settings",
        aiFixable: false,
      },
      {
        key: "photos",
        label: "Storefront & Service Photos (5+ recommended)",
        score: photosScore,
        maxScore: 10,
        isComplete: hasPhotos,
        value: `${photoCount} photo${photoCount === 1 ? "" : "s"} uploaded`,
        fixLabel: "Upload Photos",
        fixHref: "/media",
        aiFixable: false,
      },
      {
        key: "review_count",
        label: "Total Customer Reviews (10+ target)",
        score: reviewCountScore,
        maxScore: 10,
        isComplete: hasReviewCount,
        value: `${reviewCount} verified review${reviewCount === 1 ? "" : "s"}`,
        fixLabel: "Send Review Requests",
        fixHref: "/reviews",
        aiFixable: false,
      },
      {
        key: "avg_rating",
        label: "Average Star Rating (4.0★+ target)",
        score: ratingScore,
        maxScore: 10,
        isComplete: hasGoodRating,
        value: `${rating.toFixed(1)} ★ average`,
        fixLabel: "View Reviews",
        fixHref: "/reviews",
        aiFixable: false,
      },
      {
        key: "reply_rate",
        label: "Review Response Rate (80%+ target)",
        score: replyRateScore,
        maxScore: 10,
        isComplete: hasGoodReplyRate,
        value: `${Math.round(replyRate)}% response rate`,
        fixLabel: "Reply with AI",
        fixHref: "/reviews",
        aiFixable: false,
      },
      {
        key: "posts_30d",
        label: "Google Posts Activity (Last 30 Days)",
        score: postsScore,
        maxScore: 10,
        isComplete: hasRecentPosts,
        value: `${postsLast30Days} post${postsLast30Days === 1 ? "" : "s"} published in last 30 days`,
        fixLabel: "Create Post",
        fixHref: "/posts",
        aiFixable: false,
      },
    ];

    // Category groupings
    const breakdown = {
      businessInfo: {
        score: descScore + categoryScore + hoursScore + phoneScore + websiteScore,
        max: 50,
      },
      reviews: {
        score: reviewCountScore + ratingScore + replyRateScore,
        max: 30,
      },
      mediaAndPosts: {
        score: photosScore + postsScore,
        max: 20,
      },
    };

    // Actionable Recommendations
    const recommendations = [];
    if (!hasDescription) {
      recommendations.push({
        id: "rec-desc",
        category: "businessInfo",
        title: "Fix Business Description with AI",
        description: "Your business description is missing or too short. Use Gemini AI to write a high-ranking 500-character description.",
        impact: "HIGH" as const,
        actionLabel: "AI Fix Description",
        actionHref: "#ai-fix-description",
      });
    }

    if (!hasGoodReplyRate) {
      const unansweredCount = reviews.filter((r) => !r.isReplied).length;
      recommendations.push({
        id: "rec-reply",
        category: "reviews",
        title: `Reply to ${unansweredCount} pending reviews`,
        description: "Prompt review responses improve your local map pack ranking and customer conversion.",
        impact: "HIGH" as const,
        actionLabel: "Reply with AI",
        actionHref: "/reviews",
      });
    }

    if (!hasPhotos) {
      recommendations.push({
        id: "rec-photos",
        category: "mediaAndPosts",
        title: "Upload high-quality business photos",
        description: "Profiles with 5+ photos receive 42% more requests for directions on Google Maps.",
        impact: "MEDIUM" as const,
        actionLabel: "Upload to Studio",
        actionHref: "/media",
      });
    }

    if (!hasRecentPosts) {
      recommendations.push({
        id: "rec-posts",
        category: "mediaAndPosts",
        title: "Publish a fresh Google Post",
        description: "Google posts signal to local algorithms that your business is open and actively taking customers.",
        impact: "MEDIUM" as const,
        actionLabel: "Create Post",
        actionHref: "/posts",
      });
    }

    return NextResponse.json({
      score: {
        total,
        businessName: business.name,
        breakdown,
        checklist,
        recommendations,
      },
    });
  } catch (error: any) {
    console.error("[Profile Score GET] Error:", error);
    return NextResponse.json({ error: "Failed to calculate profile score" }, { status: 500 });
  }
}
