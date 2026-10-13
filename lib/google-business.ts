/**
 * Google Business Profile API Client
 *
 * Wraps the GBP REST API (v4/v1).
 * Uses the user's Google OAuth access token from their session.
 *
 * IMPORTANT: The GBP API requires your Google Cloud project to have
 * "My Business Account Management API" and "My Business Business Information API" enabled,
 * AND your app must be approved by Google for production access.
 *
 * For demo purposes, this module gracefully falls back to demo data
 * when credentials/API access are not available.
 */

const GBP_BASE_URL = "https://mybusinessaccountmanagement.googleapis.com/v1";
const GBP_INFO_BASE_URL = "https://mybusinessbusinessinformation.googleapis.com/v1";
const GBP_REVIEWS_BASE_URL = "https://mybusiness.googleapis.com/v4";

export interface GBPAccount {
  name: string; // accounts/{accountId}
  accountName: string;
  type: string;
  verificationState: string;
  vettedState: string;
}

export interface GBPLocation {
  name: string; // accounts/{accountId}/locations/{locationId}
  title: string;
  primaryPhone?: string;
  websiteUri?: string;
  storefrontAddress?: {
    addressLines: string[];
    locality: string;
    regionCode: string;
  };
  regularHours?: unknown;
  primaryCategory?: {
    displayName: string;
    categoryId: string;
  };
  metadata?: {
    mapsUri?: string;
    newReviewUri?: string;
  };
}

export interface GBPReview {
  name: string; // accounts/.../locations/.../reviews/{reviewId}
  reviewId: string;
  reviewer: {
    displayName: string;
    profilePhotoUrl?: string;
    isAnonymous?: boolean;
  };
  starRating: "ONE" | "TWO" | "THREE" | "FOUR" | "FIVE";
  comment?: string;
  createTime: string;
  updateTime: string;
  reviewReply?: {
    comment: string;
    updateTime: string;
  };
}

function starRatingToNumber(
  rating: GBPReview["starRating"]
): 1 | 2 | 3 | 4 | 5 {
  const map = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 } as const;
  return map[rating];
}

/**
 * Fetch all GBP accounts for the authenticated user.
 */
export async function listAccounts(
  accessToken: string
): Promise<GBPAccount[]> {
  const response = await fetch(`${GBP_BASE_URL}/accounts`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new GBPApiError(
      `Failed to list accounts: ${response.status}`,
      response.status,
      error
    );
  }

  const data = await response.json();
  return data.accounts ?? [];
}

/**
export function sanitizeId(id: string, prefix: string): string {
  if (!id) return "";
  return id.replace(new RegExp(`^${prefix}/`), "").trim();
}

/**
 * Fetch all locations for a GBP account.
 */
export async function listLocations(
  accessToken: string,
  accountId: string
): Promise<GBPLocation[]> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const response = await fetch(
    `${GBP_INFO_BASE_URL}/accounts/${cleanAccountId}/locations?readMask=name,title,primaryPhone,websiteUri,storefrontAddress,primaryCategory,metadata`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new GBPApiError(
      `Failed to list locations: ${response.status}`,
      response.status,
      error
    );
  }

  const data = await response.json();
  return data.locations ?? [];
}

/**
 * Fetch reviews for a location.
 */
export async function listReviews(
  accessToken: string,
  accountId: string,
  locationId: string,
  pageSize: number = 50
): Promise<GBPReview[]> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");
  const response = await fetch(
    `${GBP_REVIEWS_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/reviews?pageSize=${pageSize}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new GBPApiError(
      `Failed to list reviews: ${response.status}`,
      response.status,
      error
    );
  }

  const data = await response.json();
  return data.reviews ?? [];
}

/**
 * Reply to a review.
 */
export async function replyToReview(
  accessToken: string,
  accountId: string,
  locationId: string,
  reviewId: string,
  replyText: string
): Promise<void> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");
  const cleanReviewId = sanitizeId(reviewId, "reviews");
  const response = await fetch(
    `${GBP_REVIEWS_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/reviews/${cleanReviewId}/reply`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ comment: replyText }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new GBPApiError(
      `Failed to reply to review: ${response.status}`,
      response.status,
      error
    );
  }
}

/**
 * Create a post (Local Post) on a GBP location.
 */
export async function createLocalPost(
  accessToken: string,
  accountId: string,
  locationId: string,
  post: {
    topicType: "STANDARD" | "OFFER" | "EVENT";
    summary: string;
    callToAction?: {
      actionType: string;
      url?: string;
    };
  }
): Promise<unknown> {
  const response = await fetch(
    `${GBP_REVIEWS_BASE_URL}/accounts/${accountId}/locations/${locationId}/localPosts`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(post),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new GBPApiError(
      `Failed to create post: ${response.status}`,
      response.status,
      error
    );
  }

  return response.json();
}

/**
 * Map a GBP review to our internal Review type.
 */
export function mapGBPReview(
  gbpReview: GBPReview,
  businessId: string
): import("@/types").Review {
  // Extract reviewId from name (accounts/.../locations/.../reviews/REVIEW_ID)
  const reviewId = gbpReview.reviewId || gbpReview.name.split("/").pop()!;

  return {
    id: reviewId,
    businessId,
    googleReviewId: reviewId,
    reviewerName: gbpReview.reviewer.isAnonymous
      ? "Anonymous"
      : gbpReview.reviewer.displayName,
    reviewerPhoto: gbpReview.reviewer.profilePhotoUrl ?? null,
    rating: starRatingToNumber(gbpReview.starRating),
    comment: gbpReview.comment ?? "(No comment)",
    publishedAt: gbpReview.createTime,
    replyText: gbpReview.reviewReply?.comment ?? null,
    replyPublishedAt: gbpReview.reviewReply?.updateTime ?? null,
    isReplied: !!gbpReview.reviewReply,
    isDemo: false,
  };
}

/**
 * Custom error class for GBP API errors.
 */
export class GBPApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public rawError: string
  ) {
    super(message);
    this.name = "GBPApiError";
  }

  isAuthError(): boolean {
    return this.statusCode === 401 || this.statusCode === 403;
  }

  isNotFound(): boolean {
    return this.statusCode === 404;
  }
}

export function isGBPConfigured(): boolean {
  const id = process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID;
  const secret =
    process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET;
  return !!(id && secret && id.trim() !== "" && secret.trim() !== "");
}

