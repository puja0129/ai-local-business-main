/**
 * Profile Score Engine
 *
 * Calculates our internal heuristic profile score (0-100) based on:
 * Reviews (20), Review Responses (10), Photos (15), Business Info (20),
 * Services (10), Posts (15), and Recent Activity (10).
 *
 * NOTE: This is our proprietary optimization benchmark, NOT an official Google score.
 */

import type { Business, ProfileScore, ProfileScoreBreakdown } from "@/types";

export interface ScoringInput {
  business: Business;
  reviewCount: number;
  averageRating: number;
  unansweredReviewCount: number;
  photoCount: number;
  postCount: number; // posts in last 30 days
  daysSinceLastPost: number | null;
  hasPhone: boolean;
  hasWebsite: boolean;
  hasDescription: boolean;
  hasHours: boolean;
  serviceCount: number;
}

export function calculateProfileScore(input: ScoringInput): ProfileScore {
  const breakdown: ProfileScoreBreakdown = {
    reviews: calculateReviewScore(input),
    reviewResponses: calculateResponseScore(input),
    photos: calculatePhotoScore(input),
    businessInfo: calculateInfoScore(input),
    services: calculateServiceScore(input),
    posts: calculatePostScore(input),
    activity: calculateActivityScore(input),
  };

  const total = Object.values(breakdown).reduce(
    (sum, { score }) => sum + score,
    0
  );
  const maxTotal = Object.values(breakdown).reduce(
    (sum, { max }) => sum + max,
    0
  );

  const aiAnalysis = generateScoreAnalysis(breakdown, input);

  return {
    id: `score-${Date.now()}`,
    businessId: input.business.id,
    total,
    maxTotal,
    breakdown,
    aiAnalysis,
    calculatedAt: new Date().toISOString(),
  };
}

function calculateReviewScore(input: ScoringInput): ProfileScoreBreakdown["reviews"] {
  let score = 0;
  // Rating quality (0-12 points)
  if (input.averageRating >= 4.7) score += 12;
  else if (input.averageRating >= 4.4) score += 10;
  else if (input.averageRating >= 4.0) score += 8;
  else if (input.averageRating >= 3.5) score += 5;
  else score += 2;

  // Review volume (0-8 points)
  if (input.reviewCount >= 300) score += 8;
  else if (input.reviewCount >= 100) score += 6;
  else if (input.reviewCount >= 50) score += 4;
  else if (input.reviewCount >= 20) score += 2;
  else score += 1;

  return { score: Math.min(score, 20), max: 20 };
}

function calculateResponseScore(input: ScoringInput): ProfileScoreBreakdown["reviewResponses"] {
  const totalReviews = input.reviewCount;
  if (totalReviews === 0) return { score: 10, max: 10 };
  const responseRate = 1 - input.unansweredReviewCount / Math.max(totalReviews, 1);
  const score = Math.round(responseRate * 10);
  return { score: Math.min(Math.max(score, 0), 10), max: 10 };
}

function calculatePhotoScore(input: ScoringInput): ProfileScoreBreakdown["photos"] {
  let score = 0;
  if (input.photoCount >= 150) score = 15;
  else if (input.photoCount >= 80) score = 13;
  else if (input.photoCount >= 40) score = 10;
  else if (input.photoCount >= 20) score = 7;
  else if (input.photoCount >= 5) score = 4;
  else score = 2;
  return { score, max: 15 };
}

function calculateInfoScore(input: ScoringInput): ProfileScoreBreakdown["businessInfo"] {
  let score = 0;
  if (input.hasPhone) score += 5;
  if (input.hasWebsite) score += 5;
  if (input.hasDescription) score += 5;
  if (input.hasHours) score += 5;
  return { score, max: 20 };
}

function calculateServiceScore(input: ScoringInput): ProfileScoreBreakdown["services"] {
  const score = Math.min(input.serviceCount * 2, 10);
  return { score, max: 10 };
}

function calculatePostScore(input: ScoringInput): ProfileScoreBreakdown["posts"] {
  let score = 0;
  if (input.postCount >= 4) score = 15;
  else if (input.postCount >= 2) score = 10;
  else if (input.postCount >= 1) score = 7;
  else score = 3;
  return { score, max: 15 };
}

function calculateActivityScore(input: ScoringInput): ProfileScoreBreakdown["activity"] {
  if (input.daysSinceLastPost === null) return { score: 4, max: 10 };
  let score = 0;
  if (input.daysSinceLastPost <= 7) score = 10;
  else if (input.daysSinceLastPost <= 14) score = 8;
  else if (input.daysSinceLastPost <= 30) score = 5;
  else score = 2;
  return { score, max: 10 };
}

function generateScoreAnalysis(
  breakdown: ProfileScoreBreakdown,
  input: ScoringInput
): string {
  const recommendations: string[] = [];

  if (input.unansweredReviewCount > 0) {
    recommendations.push(`responding to the ${input.unansweredReviewCount} unanswered reviews`);
  }
  if (breakdown.posts.score < 10) {
    recommendations.push("publishing weekly updates or special offers on Google Business Profile");
  }
  if (breakdown.photos.score < 14) {
    recommendations.push("uploading fresh salon photos and customer transformations");
  }
  if (breakdown.businessInfo.score < 20) {
    recommendations.push("completing all business attributes, phone, and opening hours");
  }

  const scoreTotal = Object.values(breakdown).reduce((s, b) => s + b.score, 0);

  let summary = "";
  if (scoreTotal >= 80) {
    summary = `Your profile is strong overall (${scoreTotal}/100) with healthy review volume and complete business information. `;
  } else if (scoreTotal >= 60) {
    summary = `Your profile has solid fundamentals (${scoreTotal}/100), but significant visibility opportunities exist. `;
  } else {
    summary = `Your profile requires immediate attention (${scoreTotal}/100) to compete in local map rankings. `;
  }

  if (recommendations.length > 0) {
    summary += `Your biggest opportunities are ${recommendations.join(", and ")}.`;
  } else {
    summary += "Keep up your excellent consistency to maintain top local presence!";
  }

  return summary;
}
