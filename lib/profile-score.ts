/**
 * Profile Score Engine
 *
 * Calculates a heuristic profile score (0-100) based on:
 * reviews, responses, photos, business info, services, posts, and activity.
 *
 * IMPORTANT: This is our own scoring system — NOT an official Google score.
 */

import type { Business, ProfileScore, ProfileScoreBreakdown } from "@/types";

interface ScoringInput {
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

  const aiAnalysis = generateAnalysis(breakdown, input);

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

function calculateReviewScore(
  input: ScoringInput
): ProfileScoreBreakdown["reviews"] {
  let score = 0;
  // Rating (0-12 points)
  if (input.averageRating >= 4.5) score += 12;
  else if (input.averageRating >= 4.0) score += 9;
  else if (input.averageRating >= 3.5) score += 6;
  else if (input.averageRating >= 3.0) score += 3;
  // Volume (0-8 points)
  if (input.reviewCount >= 200) score += 8;
  else if (input.reviewCount >= 100) score += 6;
  else if (input.reviewCount >= 50) score += 4;
  else if (input.reviewCount >= 20) score += 2;
  return { score: Math.min(score, 20), max: 20 };
}

function calculateResponseScore(
  input: ScoringInput
): ProfileScoreBreakdown["reviewResponses"] {
  const totalReviews = input.reviewCount;
  if (totalReviews === 0) return { score: 10, max: 10 };
  const responseRate =
    1 - input.unansweredReviewCount / Math.max(totalReviews, 1);
  const score = Math.round(responseRate * 10);
  return { score: Math.min(score, 10), max: 10 };
}

function calculatePhotoScore(
  input: ScoringInput
): ProfileScoreBreakdown["photos"] {
  let score = 0;
  if (input.photoCount >= 100) score = 15;
  else if (input.photoCount >= 50) score = 12;
  else if (input.photoCount >= 20) score = 9;
  else if (input.photoCount >= 10) score = 6;
  else if (input.photoCount >= 5) score = 3;
  return { score, max: 15 };
}

function calculateInfoScore(
  input: ScoringInput
): ProfileScoreBreakdown["businessInfo"] {
  let score = 0;
  if (input.hasPhone) score += 5;
  if (input.hasWebsite) score += 5;
  if (input.hasDescription) score += 5;
  if (input.hasHours) score += 5;
  return { score, max: 20 };
}

function calculateServiceScore(
  input: ScoringInput
): ProfileScoreBreakdown["services"] {
  const score = Math.min(input.serviceCount * 2, 10);
  return { score, max: 10 };
}

function calculatePostScore(
  input: ScoringInput
): ProfileScoreBreakdown["posts"] {
  let score = 0;
  if (input.postCount >= 4) score = 15;
  else if (input.postCount >= 2) score = 10;
  else if (input.postCount >= 1) score = 7;
  return { score, max: 15 };
}

function calculateActivityScore(
  input: ScoringInput
): ProfileScoreBreakdown["activity"] {
  if (input.daysSinceLastPost === null) return { score: 0, max: 10 };
  let score = 0;
  if (input.daysSinceLastPost <= 7) score = 10;
  else if (input.daysSinceLastPost <= 14) score = 8;
  else if (input.daysSinceLastPost <= 30) score = 5;
  else if (input.daysSinceLastPost <= 60) score = 2;
  return { score, max: 10 };
}

function generateAnalysis(
  breakdown: ProfileScoreBreakdown,
  input: ScoringInput
): string {
  const issues: string[] = [];
  const strengths: string[] = [];

  const { reviews, reviewResponses, photos, businessInfo, services, posts, activity } = breakdown;

  if (reviews.score / reviews.max >= 0.8) strengths.push("excellent ratings");
  if (reviewResponses.score / reviewResponses.max < 0.5) {
    issues.push(`responding to ${input.unansweredReviewCount} unanswered reviews`);
  }
  if (photos.score / photos.max < 0.6) issues.push("adding more photos");
  if (posts.score / posts.max < 0.5) issues.push("increasing post frequency");
  if (businessInfo.score / businessInfo.max < 0.8) {
    issues.push("completing your business information");
  }

  const total = Object.values(breakdown).reduce((s, { score }) => s + score, 0);
  const max = Object.values(breakdown).reduce((s, { max }) => s + max, 0);
  const pct = Math.round((total / max) * 100);

  let analysis = "";
  if (pct >= 80) {
    analysis = `Your profile is strong overall${strengths.length ? ` with ${strengths.join(" and ")}` : ""}. `;
  } else if (pct >= 60) {
    analysis = "Your profile has a solid foundation but there is clear room for improvement. ";
  } else {
    analysis = "Your profile needs significant attention to compete effectively in local search. ";
  }

  if (issues.length > 0) {
    analysis += `Your biggest opportunities are ${issues.join(", ")}.`;
  } else {
    analysis += "Keep up the excellent work to maintain your strong local presence.";
  }

  return analysis;
}
