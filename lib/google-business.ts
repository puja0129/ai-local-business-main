/**
 * Google Business Profile API Client
 *
 * Wraps the GBP REST API (v4 / v1).
 * Uses the user's Google OAuth access token from their session.
 *
 * Scopes:
 * - https://www.googleapis.com/auth/business.manage
 *
 * Valid endpoints:
 * - Account Management: https://mybusinessaccountmanagement.googleapis.com/v1/accounts
 * - Business Information: https://mybusinessbusinessinformation.googleapis.com/v1
 * - Reviews & Posts & Media: https://mybusiness.googleapis.com/v4
 */

const GBP_BASE_URL = "https://mybusinessaccountmanagement.googleapis.com/v1";
const GBP_INFO_BASE_URL = "https://mybusinessbusinessinformation.googleapis.com/v1";
const GBP_REVIEWS_BASE_URL = "https://mybusiness.googleapis.com/v4";

export interface GBPAccount {
  name: string; // accounts/{accountId}
  accountName?: string;
  type?: string;
  verificationState?: string;
  vettedState?: string;
}

export interface GBPLocation {
  name: string; // accounts/{accountId}/locations/{locationId} or locations/{locationId}
  title: string;
  storefrontAddress?: {
    addressLines?: string[];
    locality?: string;
    administrativeArea?: string;
    postalCode?: string;
    regionCode?: string;
  };
  phoneNumbers?: {
    primaryPhone?: string;
    additionalPhones?: string[];
  };
  categories?: {
    primaryCategory?: {
      displayName?: string;
      categoryId?: string;
      name?: string;
    };
    additionalCategories?: Array<{
      displayName?: string;
      categoryId?: string;
    }>;
  };
  websiteUri?: string;
  regularHours?: unknown;
  profile?: {
    description?: string;
  };
  metadata?: {
    mapsUri?: string;
    newReviewUri?: string;
    placeId?: string;
    hasPendingEdits?: boolean;
    canDelete?: boolean;
  };
}

export interface GBPReview {
  name: string; // accounts/.../locations/.../reviews/{reviewId}
  reviewId?: string;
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

export interface GBPMediaItem {
  name: string; // accounts/.../locations/.../media/{mediaId}
  mediaFormat: "PHOTO" | "VIDEO";
  googleUrl: string;
  thumbnailUrl?: string;
  createTime: string;
  locationAssociation?: {
    category?: string;
  };
  dimensions?: {
    widthPixels?: number;
    heightPixels?: number;
  };
}

export interface GBPLocalPost {
  name: string; // accounts/.../locations/.../localPosts/{localPostId}
  languageCode?: string;
  summary: string;
  callToAction?: {
    actionType: string;
    url?: string;
  };
  createTime?: string;
  updateTime?: string;
  state?: string;
  topicType?: "STANDARD" | "EVENT" | "OFFER" | "ALERT";
  media?: Array<{
    googleUrl?: string;
    mediaFormat?: string;
  }>;
}

export interface AuthorizedLocationInfo {
  id: string;
  googleLocationId: string;
  googleAccountId: string | null;
  accountId: string;
  locationId: string;
  title: string;
  category: string;
  address: string;
  location: string;
  phone: string | null;
  website: string | null;
  description: string | null;
  mapsUri: string | null;
  newReviewUri: string | null;
  placeId: string | null;
  verificationState: string;
  accountType?: string;
  accountName?: string;
  rating: number;
  reviewCount: number;
}

export function sanitizeId(id: string, prefix: string): string {
  if (!id) return "";
  return id.replace(new RegExp(`^${prefix}/`), "").trim();
}

function starRatingToNumber(
  rating: GBPReview["starRating"]
): 1 | 2 | 3 | 4 | 5 {
  const map = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 } as const;
  return map[rating] || 5;
}

/**
 * Fetch all GBP accounts for the authenticated user.
 */
export async function listAccounts(accessToken: string): Promise<GBPAccount[]> {
  const response = await fetch(`${GBP_BASE_URL}/accounts`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(5000),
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
 * Fetch all locations for a GBP account.
 * Uses exact readMask allowed by Google Business Information API v1.
 * Falls back to wildcard accounts/-/locations if needed.
 */
export async function listLocations(
  accessToken: string,
  accountId?: string
): Promise<GBPLocation[]> {
  const readMask =
    "name,title,storefrontAddress,websiteUri,phoneNumbers,categories,regularHours,metadata,profile";

  const cleanAccountId = accountId ? sanitizeId(accountId, "accounts") : "-";

  // Try specific account first
  let url = `${GBP_INFO_BASE_URL}/accounts/${cleanAccountId}/locations?readMask=${readMask}`;
  let response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(5000),
  });

  // If specific account returned error or empty, try wildcard fallback
  if (!response.ok && cleanAccountId !== "-") {
    url = `${GBP_INFO_BASE_URL}/accounts/-/locations?readMask=${readMask}`;
    response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(5000),
    });
  }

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
 * Automatically fetch ALL authorized Google Business Profile accounts and locations.
 * Queries all accounts + wildcard manager permissions to ensure zero missing profiles.
 */
export async function fetchAllAuthorizedLocations(
  accessToken: string
): Promise<AuthorizedLocationInfo[]> {
  const discoveredMap = new Map<string, AuthorizedLocationInfo>();

  // 1. Fetch all accounts
  let accounts: GBPAccount[] = [];
  try {
    accounts = await listAccounts(accessToken);
  } catch (accErr: any) {
    console.warn("[GBP] Account listing warning:", accErr?.message || accErr);
  }

  // Helper to parse location into AuthorizedLocationInfo
  const parseLocation = (
    loc: GBPLocation,
    defaultAccount?: GBPAccount
  ): AuthorizedLocationInfo => {
    let accId = defaultAccount ? sanitizeId(defaultAccount.name, "accounts") : "";
    let locId = sanitizeId(loc.name, "locations");

    if (loc.name.includes("accounts/")) {
      const parts = loc.name.split("/");
      if (parts.length >= 4) {
        accId = parts[1];
        locId = parts[3];
      }
    }

    const addressLines = loc.storefrontAddress?.addressLines || [];
    const locality = loc.storefrontAddress?.locality || "";
    const adminArea = loc.storefrontAddress?.administrativeArea || "";
    const locationName = [locality, adminArea].filter(Boolean).join(", ");
    const fullAddress = addressLines.length > 0
      ? `${addressLines.join(", ")}${locationName ? `, ${locationName}` : ""}`
      : locationName;

    const category =
      loc.categories?.primaryCategory?.displayName ||
      loc.categories?.primaryCategory?.name?.replace(/^gcid:/, "").replace(/_/g, " ") ||
      "Local Business";

    return {
      id: `loc-${accId || "wild"}-${locId}`,
      googleLocationId: loc.name,
      googleAccountId: accId ? `accounts/${accId}` : (defaultAccount?.name || null),
      accountId: accId,
      locationId: locId,
      title: loc.title || "Google Business Profile",
      category,
      address: fullAddress,
      location: locationName || locality || "Location",
      phone: loc.phoneNumbers?.primaryPhone || null,
      website: loc.websiteUri || null,
      description: loc.profile?.description || null,
      mapsUri: loc.metadata?.mapsUri || null,
      newReviewUri: loc.metadata?.newReviewUri || null,
      placeId: loc.metadata?.placeId || null,
      verificationState: loc.metadata?.hasPendingEdits
        ? "PENDING_EDITS"
        : (defaultAccount?.verificationState || "VERIFIED"),
      accountType: defaultAccount?.type || "PERSONAL",
      accountName: defaultAccount?.accountName || "Google Account",
      rating: 0,
      reviewCount: 0,
    };
  };

  // 2. Query locations under each account
  for (const acc of accounts) {
    try {
      const accLocations = await listLocations(accessToken, acc.name);
      for (const loc of accLocations) {
        const info = parseLocation(loc, acc);
        discoveredMap.set(info.locationId, info);
      }
    } catch (e: any) {
      console.warn(`[GBP] Failed fetching locations for account ${acc.name}:`, e?.message || e);
    }
  }

  // 3. Query wildcard accounts/-/locations (discovers manager-granted profiles)
  try {
    const wildcardLocations = await listLocations(accessToken, "-");
    for (const loc of wildcardLocations) {
      const locId = sanitizeId(loc.name, "locations") || loc.name.split("/").pop() || "";
      if (!discoveredMap.has(locId)) {
        const info = parseLocation(loc);
        discoveredMap.set(locId, info);
      }
    }
  } catch (wildErr: any) {
    console.warn("[GBP] Wildcard locations discovery notice:", wildErr?.message || wildErr);
  }

  const allLocations = Array.from(discoveredMap.values());

  // 4. Enrich locations with review counts & ratings
  for (const item of allLocations) {
    if (item.accountId && item.locationId) {
      try {
        const rev = await listReviews(accessToken, item.accountId, item.locationId, 1);
        if (rev.totalReviewCount !== undefined) {
          item.reviewCount = rev.totalReviewCount;
        }
        if (rev.averageRating !== undefined) {
          item.rating = rev.averageRating;
        }
      } catch (revErr) {
        // Non-blocking
      }
    }
  }

  return allLocations;
}

/**
 * Fetch reviews for a location.
 */
export async function listReviews(
  accessToken: string,
  accountId: string,
  locationId: string,
  pageSize: number = 50
): Promise<{ reviews: GBPReview[]; averageRating?: number; totalReviewCount?: number }> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");

  const response = await fetch(
    `${GBP_REVIEWS_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/reviews?pageSize=${pageSize}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10000),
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
  return {
    reviews: data.reviews ?? [],
    averageRating: data.averageRating,
    totalReviewCount: data.totalReviewCount,
  };
}

/**
 * Reply to a review on Google Business Profile.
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
      signal: AbortSignal.timeout(5000),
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
 * Fetch media (photos/videos) from GBP location.
 */
export async function listMedia(
  accessToken: string,
  accountId: string,
  locationId: string,
  pageSize: number = 100
): Promise<GBPMediaItem[]> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");

  const response = await fetch(
    `${GBP_REVIEWS_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/media?pageSize=${pageSize}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(5000),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new GBPApiError(
      `Failed to list media: ${response.status}`,
      response.status,
      error
    );
  }

  const data = await response.json();
  return data.mediaItems ?? [];
}

/**
 * Upload a photo/media to GBP location.
 */
export async function createMedia(
  accessToken: string,
  accountId: string,
  locationId: string,
  mediaData: {
    mediaFormat: "PHOTO" | "VIDEO";
    locationAssociation?: { category: string };
    sourceUrl: string;
  }
): Promise<unknown> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");

  const response = await fetch(
    `${GBP_REVIEWS_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/media`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(mediaData),
      signal: AbortSignal.timeout(6000),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new GBPApiError(
      `Failed to create media: ${response.status}`,
      response.status,
      error
    );
  }

  return response.json();
}

/**
 * Fetch local posts from GBP location.
 */
export async function listLocalPosts(
  accessToken: string,
  accountId: string,
  locationId: string,
  pageSize: number = 20
): Promise<GBPLocalPost[]> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");

  const response = await fetch(
    `${GBP_REVIEWS_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/localPosts?pageSize=${pageSize}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(5000),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new GBPApiError(
      `Failed to list local posts: ${response.status}`,
      response.status,
      error
    );
  }

  const data = await response.json();
  return data.localPosts ?? [];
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
    media?: Array<{
      mediaFormat: "PHOTO";
      sourceUrl: string;
    }>;
  }
): Promise<unknown> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");

  const response = await fetch(
    `${GBP_REVIEWS_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/localPosts`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        languageCode: "en",
        ...post,
      }),
      signal: AbortSignal.timeout(6000),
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
 * Map a GBP review to internal Review type.
 */
export function mapGBPReview(
  gbpReview: GBPReview,
  businessId: string
): import("@/types").Review {
  const reviewId = gbpReview.reviewId || gbpReview.name.split("/").pop()!;

  return {
    id: reviewId,
    businessId,
    googleReviewId: gbpReview.name,
    reviewerName: gbpReview.reviewer.isAnonymous
      ? "Anonymous Customer"
      : gbpReview.reviewer.displayName || "Google User",
    reviewerPhoto: gbpReview.reviewer.profilePhotoUrl ?? null,
    rating: starRatingToNumber(gbpReview.starRating),
    comment: gbpReview.comment ?? "",
    publishedAt: gbpReview.createTime,
    replyText: gbpReview.reviewReply?.comment ?? null,
    replyPublishedAt: gbpReview.reviewReply?.updateTime ?? null,
    isReplied: !!gbpReview.reviewReply?.comment,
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

  isExpiredToken(): boolean {
    return this.statusCode === 401;
  }

  isPermissionDenied(): boolean {
    return this.statusCode === 403;
  }

  isNotFound(): boolean {
    return this.statusCode === 404;
  }

  getUserFriendlyMessage(): string {
    if (this.statusCode === 401) {
      return "Google access token has expired or is invalid. Please sign out and sign in again with Google to refresh permissions.";
    }
    if (this.statusCode === 403) {
      return "Google Business Profile permission denied. Please verify that this Google account is an owner or manager and granted the required permissions.";
    }
    if (this.statusCode === 404) {
      return "Google Business Profile location not found or has been unlinked on Google Maps.";
    }
    return this.message;
  }
}

export function isGBPConfigured(): boolean {
  const id = process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID;
  const secret =
    process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET;
  return !!(id && secret && id.trim() !== "" && secret.trim() !== "");
}
