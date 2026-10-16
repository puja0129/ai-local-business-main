/**
 * Google Business Profile API Client
 *
 * Implements real Google Business Profile REST APIs:
 * - Account Management API: https://mybusinessaccountmanagement.googleapis.com/v1/accounts
 * - Business Information API: https://mybusinessbusinessinformation.googleapis.com/v1/accounts/{accountId}/locations
 * - Verifications API: https://mybusinessverifications.googleapis.com/v1
 * - Performance API: https://businessprofileperformance.googleapis.com/v1
 * - Reviews, Posts & Media: https://mybusiness.googleapis.com/v4
 *
 * Scopes:
 * - https://www.googleapis.com/auth/business.manage
 */

import type {
  GBPPerformanceData,
  GBPAttributeItem,
  GBPServiceItem,
  GBPOperatingHours,
  Review,
} from "@/types";

const GBP_ACCOUNT_BASE_URL = "https://mybusinessaccountmanagement.googleapis.com/v1";
const GBP_INFO_BASE_URL = "https://mybusinessbusinessinformation.googleapis.com/v1";
const GBP_VERIFICATIONS_BASE_URL = "https://mybusinessverifications.googleapis.com/v1";
const GBP_PERFORMANCE_BASE_URL = "https://businessprofileperformance.googleapis.com/v1";
const GBP_V4_BASE_URL = "https://mybusiness.googleapis.com/v4";

export interface GBPAccount {
  name: string; // accounts/{accountId}
  accountName?: string;
  type?: string; // PERSONAL, LOCATION_GROUP, ORGANIZATION, USER_GROUP
  role?: string;
  verificationState?: string;
  vettedState?: string;
}

export interface GBPLocation {
  name: string; // accounts/{accountId}/locations/{locationId} or locations/{locationId}
  title: string;
  storeCode?: string;
  languageCode?: string;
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
  regularHours?: {
    periods?: Array<{
      openDay: string;
      openTime: { hours?: number; minutes?: number };
      closeDay?: string;
      closeTime?: { hours?: number; minutes?: number };
    }>;
  };
  specialHours?: unknown;
  serviceItems?: Array<{
    structuredServiceItem?: {
      serviceTypeId?: string;
      description?: string;
    };
    freeFormServiceItem?: {
      category?: string;
      label?: {
        displayName: string;
        description?: string;
      };
    };
    price?: {
      currencyCode?: string;
      units?: string;
    };
  }>;
  profile?: {
    description?: string;
  };
  openInfo?: {
    status?: "OPEN" | "CLOSED_PERMANENTLY" | "CLOSED_TEMPORARILY";
    canReopen?: boolean;
    openingDate?: { year?: number; month?: number; day?: number };
  };
  metadata?: {
    mapsUri?: string;
    newReviewUri?: string;
    placeId?: string;
    hasPendingEdits?: boolean;
    canDelete?: boolean;
    hasVoiceOfMerchant?: boolean;
  };
  labels?: string[];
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
  attribution?: {
    profileName?: string;
    profilePhotoUrl?: string;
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
  event?: {
    title?: string;
    schedule?: {
      startDate?: { year?: number; month?: number; day?: number };
      startTime?: { hours?: number; minutes?: number };
      endDate?: { year?: number; month?: number; day?: number };
      endTime?: { hours?: number; minutes?: number };
    };
  };
  offer?: {
    couponCode?: string;
    redeemOnlineUrl?: string;
    termsConditions?: string;
  };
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
  verificationDetails?: {
    hasVoiceOfMerchant?: boolean;
    hasBusinessAuthority?: boolean;
    verifyActionRequired?: boolean;
    reason?: string;
  };
  accountType?: string;
  accountName?: string;
  rating: number;
  reviewCount: number;
  photoCount: number;
  regularHours?: GBPOperatingHours[] | any;
  specialHours?: any;
  services?: GBPServiceItem[];
  attributes?: GBPAttributeItem[];
  performance?: GBPPerformanceData | null;
  metadata?: {
    mapsUri?: string | null;
    newReviewUri?: string | null;
    placeId?: string | null;
    hasPendingEdits?: boolean;
    canDelete?: boolean;
    hasVoiceOfMerchant?: boolean;
  };
}

export interface LocationDiscoveryResult {
  accounts: GBPAccount[];
  locations: AuthorizedLocationInfo[];
  status:
    | "success"
    | "no_accounts"
    | "no_locations"
    | "api_not_enabled"
    | "permission_denied"
    | "token_expired"
    | "quota_exceeded"
    | "error";
  errorDetails?: {
    statusCode?: number;
    message: string;
    reason?: string;
    helpUrl?: string;
    projectId?: string;
    rawError?: string;
  };
}

/**
 * Custom error class for GBP API errors.
 */
export class GBPApiError extends Error {
  public status?: string;
  public reason?: string;
  public details?: any;
  public helpUrl?: string;
  public projectId?: string;

  constructor(
    message: string,
    public statusCode: number,
    public rawError: string = "",
    status?: string,
    reason?: string,
    details?: any
  ) {
    super(message);
    this.name = "GBPApiError";
    this.status = status;
    this.reason = reason;
    this.details = details;

    const projMatch =
      message.match(/project[s]?\/([0-9a-zA-Z_-]+)/i) ||
      message.match(/project ([0-9]+)/i);
    if (projMatch) {
      this.projectId = projMatch[1];
    }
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

  isServiceDisabled(): boolean {
    return (
      this.reason === "SERVICE_DISABLED" ||
      this.message.includes("has not been used in project") ||
      this.message.includes("is disabled")
    );
  }

  isNotFound(): boolean {
    return this.statusCode === 404;
  }

  isQuotaExceeded(): boolean {
    return this.statusCode === 429;
  }

  getUserFriendlyMessage(): string {
    if (this.statusCode === 401) {
      return "Google access token has expired. Please sign out and sign in again with Google to refresh permissions.";
    }
    if (this.statusCode === 403) {
      if (this.isServiceDisabled()) {
        const proj = this.projectId || process.env.GOOGLE_PROJECT_ID || "elated-graph-511805-b7";
        return `Google Business Profile API is disabled on Google Cloud project ${proj}. Please enable 'My Business Account Management API' and 'My Business Business Information API' in Google Cloud Console.`;
      }
      return "Google Business Profile permission denied (HTTP 403). Verify that your Google account has Owner or Manager permissions on business.google.com and granted the 'business.manage' scope.";
    }
    if (this.statusCode === 404) {
      return "Google Business Profile account or location not found on Google Maps.";
    }
    if (this.statusCode === 429) {
      return "Google API rate limit exceeded (HTTP 429). Please wait a moment and try again.";
    }
    return this.message;
  }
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
 * Format Google periods to clean GBPOperatingHours
 */
export function formatRegularHours(rawHours: any): GBPOperatingHours[] {
  if (!rawHours?.periods || !Array.isArray(rawHours.periods)) return [];

  const dayOrder = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

  return rawHours.periods.map((p: any) => {
    const formatTime = (t: any) => {
      if (!t || t.hours === undefined) return "";
      const h = String(t.hours).padStart(2, "0");
      const m = String(t.minutes || 0).padStart(2, "0");
      return `${h}:${m}`;
    };

    return {
      openDay: p.openDay,
      openTime: formatTime(p.openTime),
      closeTime: formatTime(p.closeTime),
      isClosed: false,
    };
  }).sort((a: any, b: any) => dayOrder.indexOf(a.openDay) - dayOrder.indexOf(b.openDay));
}

/**
 * Fetch all GBP accounts for the authenticated user.
 * Supports pagination through nextPageToken.
 */
export async function listAccounts(accessToken: string): Promise<GBPAccount[]> {
  const allAccounts: GBPAccount[] = [];
  let pageToken = "";
  let isFirst = true;

  while (isFirst || pageToken) {
    isFirst = false;
    const url = new URL(`${GBP_ACCOUNT_BASE_URL}/accounts`);
    url.searchParams.set("pageSize", "20");
    if (pageToken) url.searchParams.set("pageToken", pageToken);

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let parsedError: any = null;
      try {
        parsedError = JSON.parse(errorText);
      } catch {}

      const msg = parsedError?.error?.message || `Failed to list accounts: ${response.status}`;
      const status = parsedError?.error?.status || "";
      const reason = parsedError?.error?.details?.[0]?.reason || "";
      const details = parsedError?.error?.details || [];

      throw new GBPApiError(
        msg,
        response.status,
        errorText,
        status,
        reason,
        details
      );
    }

    const data = await response.json();
    if (data.accounts && Array.isArray(data.accounts)) {
      allAccounts.push(...data.accounts);
    }
    pageToken = data.nextPageToken || "";
  }

  return allAccounts;
}

/**
 * Fetch all locations for a GBP account.
 * Supports pagination through nextPageToken.
 * Handles readMask errors with automatic fallback.
 */
export async function listLocations(
  accessToken: string,
  accountId?: string
): Promise<GBPLocation[]> {
  const cleanAccountId = accountId ? sanitizeId(accountId, "accounts") : "";
  if (!cleanAccountId || cleanAccountId === "-") {
    return [];
  }

  const fullReadMask =
    "name,title,storeCode,phoneNumbers,categories,storefrontAddress,websiteUri,regularHours,specialHours,serviceArea,labels,latlng,openInfo,metadata,profile,relationshipData,moreHours,serviceItems";
  const safeReadMask =
    "name,title,storefrontAddress,websiteUri,phoneNumbers,categories,regularHours,metadata,profile,openInfo";

  const allLocations: GBPLocation[] = [];

  const fetchPages = async (mask: string) => {
    let pageToken = "";
    let isFirst = true;

    while (isFirst || pageToken) {
      isFirst = false;
      const url = new URL(`${GBP_INFO_BASE_URL}/accounts/${cleanAccountId}/locations`);
      url.searchParams.set("readMask", mask);
      url.searchParams.set("pageSize", "100");
      if (pageToken) url.searchParams.set("pageToken", pageToken);

      const res = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        const errorText = await res.text();
        let parsed: any = null;
        try {
          parsed = JSON.parse(errorText);
        } catch {}

        const msg = parsed?.error?.message || `Locations API error: ${res.status}`;
        const status = parsed?.error?.status;
        const reason = parsed?.error?.details?.[0]?.reason;
        throw new GBPApiError(msg, res.status, errorText, status, reason);
      }

      const data = await res.json();
      if (data.locations && Array.isArray(data.locations)) {
        allLocations.push(...data.locations);
      }

      pageToken = data.nextPageToken || "";
    }
  };

  try {
    await fetchPages(fullReadMask);
  } catch (err: any) {
    if (err?.statusCode === 400) {
      allLocations.length = 0;
      await fetchPages(safeReadMask);
    } else {
      throw err;
    }
  }

  return allLocations;
}

/**
 * Fetch attributes for a location from Business Information API.
 */
export async function getLocationAttributes(
  accessToken: string,
  locationId: string
): Promise<GBPAttributeItem[]> {
  const cleanId = sanitizeId(locationId, "locations");
  if (!cleanId) return [];

  try {
    const response = await fetch(
      `${GBP_INFO_BASE_URL}/locations/${cleanId}/attributes`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(6000),
      }
    );

    if (!response.ok) return [];

    const data = await response.json();
    if (!data.attributes || !Array.isArray(data.attributes)) return [];

    return data.attributes.map((attr: any) => {
      let val: string | boolean | string[] = "Enabled";
      if (attr.values) val = attr.values;
      else if (attr.repeatedEnumValue?.setValues) val = attr.repeatedEnumValue.setValues;
      else if (attr.valueType === "BOOL") val = true;

      return {
        attributeId: attr.name ? attr.name.split("/").pop() || attr.name : attr.attributeId || "attribute",
        displayName: attr.displayName || attr.attributeId?.replace(/_/g, " ") || "Feature",
        value: val,
      };
    });
  } catch {
    return [];
  }
}

/**
 * Fetch Voice of Merchant verification state.
 */
export async function getVoiceOfMerchantState(
  accessToken: string,
  locationId: string
): Promise<{
  hasVoiceOfMerchant: boolean;
  hasBusinessAuthority: boolean;
  verifyActionRequired: boolean;
  reason?: string;
}> {
  const cleanId = sanitizeId(locationId, "locations");
  if (!cleanId) {
    return {
      hasVoiceOfMerchant: false,
      hasBusinessAuthority: false,
      verifyActionRequired: false,
      reason: "Location ID unavailable",
    };
  }

  try {
    const response = await fetch(
      `${GBP_VERIFICATIONS_BASE_URL}/locations/${cleanId}/VoiceOfMerchantState`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(6000),
      }
    );

    if (!response.ok) {
      return {
        hasVoiceOfMerchant: false,
        hasBusinessAuthority: false,
        verifyActionRequired: false,
        reason: `Verifications API status ${response.status}`,
      };
    }

    const data = await response.json();
    return {
      hasVoiceOfMerchant: !!data.hasVoiceOfMerchant,
      hasBusinessAuthority: !!data.hasBusinessAuthority,
      verifyActionRequired: !!data.verify,
    };
  } catch (e: any) {
    return {
      hasVoiceOfMerchant: false,
      hasBusinessAuthority: false,
      verifyActionRequired: false,
      reason: e?.message || "Unavailable",
    };
  }
}

/**
 * Fetch Performance Metrics (Past 30 Days) via Google Business Profile Performance API.
 */
export async function getPerformanceAnalytics(
  accessToken: string,
  locationId: string
): Promise<GBPPerformanceData | null> {
  const cleanId = sanitizeId(locationId, "locations");
  if (!cleanId) return null;

  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const metrics = [
      "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH",
      "BUSINESS_IMPRESSIONS_MOBILE_SEARCH",
      "BUSINESS_IMPRESSIONS_DESKTOP_MAPS",
      "BUSINESS_IMPRESSIONS_MOBILE_MAPS",
      "WEBSITE_CLICKS",
      "CALL_CLICKS",
      "BUSINESS_DIRECTION_REQUESTS",
      "BUSINESS_CONVERSATIONS",
      "BUSINESS_BOOKINGS",
    ];

    const url = new URL(
      `${GBP_PERFORMANCE_BASE_URL}/locations/${cleanId}:fetchMultiDailyMetricsTimeSeries`
    );

    metrics.forEach((m) => url.searchParams.append("dailyMetrics", m));

    url.searchParams.set("dailyRange.start_date.year", String(thirtyDaysAgo.getUTCFullYear()));
    url.searchParams.set("dailyRange.start_date.month", String(thirtyDaysAgo.getUTCMonth() + 1));
    url.searchParams.set("dailyRange.start_date.day", String(thirtyDaysAgo.getUTCDate()));

    url.searchParams.set("dailyRange.end_date.year", String(now.getUTCFullYear()));
    url.searchParams.set("dailyRange.end_date.month", String(now.getUTCMonth() + 1));
    url.searchParams.set("dailyRange.end_date.day", String(now.getUTCDate()));

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(7000),
    });

    if (!response.ok) {
      let reason = "Performance data unavailable from Google API";
      if (response.status === 403) {
        reason = "Google Business Profile Performance API permission denied or API not yet enabled in Google Cloud Console.";
      } else if (response.status === 404) {
        reason = "Performance metrics not yet available for this location.";
      }
      return {
        status: "unavailable",
        errorReason: reason,
      };
    }

    const data = await response.json();
    const seriesList = data.multiDailyMetricTimeSeries || [];

    let desktopSearch = 0;
    let mobileSearch = 0;
    let desktopMaps = 0;
    let mobileMaps = 0;
    let websiteClicks = 0;
    let callClicks = 0;
    let directionRequests = 0;
    let conversations = 0;
    let bookings = 0;

    const dateMap = new Map<string, { views: number; actions: number }>();

    for (const item of seriesList) {
      const dailySeries = item.dailyMetricTimeSeries || [];
      for (const series of dailySeries) {
        const metricName = series.dailyMetric;
        const datedValues = series.timeSeries?.datedValues || [];

        for (const dv of datedValues) {
          const val = Number(dv.value || 0);
          const dateStr = dv.date
            ? `${dv.date.year}-${String(dv.date.month).padStart(2, "0")}-${String(dv.date.day).padStart(2, "0")}`
            : "unknown";

          if (!dateMap.has(dateStr)) {
            dateMap.set(dateStr, { views: 0, actions: 0 });
          }
          const dayEntry = dateMap.get(dateStr)!;

          if (metricName === "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH") {
            desktopSearch += val;
            dayEntry.views += val;
          } else if (metricName === "BUSINESS_IMPRESSIONS_MOBILE_SEARCH") {
            mobileSearch += val;
            dayEntry.views += val;
          } else if (metricName === "BUSINESS_IMPRESSIONS_DESKTOP_MAPS") {
            desktopMaps += val;
            dayEntry.views += val;
          } else if (metricName === "BUSINESS_IMPRESSIONS_MOBILE_MAPS") {
            mobileMaps += val;
            dayEntry.views += val;
          } else if (metricName === "WEBSITE_CLICKS") {
            websiteClicks += val;
            dayEntry.actions += val;
          } else if (metricName === "CALL_CLICKS") {
            callClicks += val;
            dayEntry.actions += val;
          } else if (metricName === "BUSINESS_DIRECTION_REQUESTS") {
            directionRequests += val;
            dayEntry.actions += val;
          } else if (metricName === "BUSINESS_CONVERSATIONS") {
            conversations += val;
            dayEntry.actions += val;
          } else if (metricName === "BUSINESS_BOOKINGS") {
            bookings += val;
            dayEntry.actions += val;
          }
        }
      }
    }

    const totalViews = desktopSearch + mobileSearch + desktopMaps + mobileMaps;
    const timeSeries = Array.from(dateMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, counts]) => ({
        date,
        views: counts.views,
        actions: counts.actions,
      }));

    return {
      status: "available",
      totalViews,
      desktopSearchImpressions: desktopSearch,
      mobileSearchImpressions: mobileSearch,
      desktopMapsImpressions: desktopMaps,
      mobileMapsImpressions: mobileMaps,
      websiteClicks,
      callClicks,
      directionRequests,
      conversations,
      bookings,
      timeSeries,
    };
  } catch (err: any) {
    return {
      status: "unavailable",
      errorReason: err?.message || "Could not retrieve performance metrics from Google.",
    };
  }
}

/**
 * Automatically fetch ALL authorized Google Business Profile accounts and locations.
 * Differentiates account status, permission denial, disabled APIs, and zero profiles.
 * Never invents placeholder data or simulates false discovery.
 */
export async function fetchAllAuthorizedLocations(
  accessToken: string
): Promise<LocationDiscoveryResult> {
  const discoveredMap = new Map<string, AuthorizedLocationInfo>();

  // 1. Fetch all accounts
  let accounts: GBPAccount[] = [];
  try {
    accounts = await listAccounts(accessToken);
  } catch (accErr: any) {
    console.error("[GBP Discovery] Account listing failed:", accErr);

    const status = accErr.statusCode || 500;
    const msg = accErr.message || "Failed to list Google Business Profile accounts";
    const reason = accErr.reason || "";
    const isServiceDisabled =
      accErr.isServiceDisabled?.() ||
      reason === "SERVICE_DISABLED" ||
      msg.includes("has not been used in project") ||
      msg.includes("is disabled");

    if (status === 401) {
      return {
        accounts: [],
        locations: [],
        status: "token_expired",
        errorDetails: {
          statusCode: 401,
          message: "Google access token has expired. Please sign out and sign in again with Google to refresh permissions.",
          reason: "UNAUTHENTICATED",
          rawError: accErr.rawError,
        },
      };
    }

    if (status === 403) {
      if (isServiceDisabled) {
        const projectId = accErr.projectId || process.env.GOOGLE_PROJECT_ID || "elated-graph-511805-b7";
        return {
          accounts: [],
          locations: [],
          status: "api_not_enabled",
          errorDetails: {
            statusCode: 403,
            message: `Google My Business Account Management API is disabled on Google Cloud project (${projectId}). Please enable 'My Business Account Management API' and 'My Business Business Information API' in Google Cloud Console.`,
            reason: "SERVICE_DISABLED",
            projectId,
            helpUrl: `https://console.developers.google.com/apis/api/mybusinessaccountmanagement.googleapis.com/overview?project=${projectId}`,
            rawError: accErr.rawError,
          },
        };
      }

      return {
        accounts: [],
        locations: [],
        status: "permission_denied",
        errorDetails: {
          statusCode: 403,
          message: "Google Business Profile permission denied (HTTP 403). Make sure this Google account has Owner or Manager permissions on business.google.com and granted the 'business.manage' scope.",
          reason: reason || "PERMISSION_DENIED",
          helpUrl: "https://business.google.com",
          rawError: accErr.rawError,
        },
      };
    }

    if (status === 429) {
      return {
        accounts: [],
        locations: [],
        status: "quota_exceeded",
        errorDetails: {
          statusCode: 429,
          message: "Google API rate limit exceeded (HTTP 429). Please wait a few moments and try again.",
          reason: "RATE_LIMIT_EXCEEDED",
          rawError: accErr.rawError,
        },
      };
    }

    return {
      accounts: [],
      locations: [],
      status: "error",
      errorDetails: {
        statusCode: status,
        message: msg,
        reason,
        rawError: accErr.rawError,
      },
    };
  }

  // 2. If 0 accounts returned with HTTP 200 OK
  if (!accounts || accounts.length === 0) {
    return {
      accounts: [],
      locations: [],
      status: "no_accounts",
    };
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
    const postalCode = loc.storefrontAddress?.postalCode || "";
    const locationName = [locality, adminArea].filter(Boolean).join(", ");
    const fullAddress = addressLines.length > 0
      ? `${addressLines.join(", ")}${locationName ? `, ${locationName}` : ""}${postalCode ? ` ${postalCode}` : ""}`
      : locationName;

    const category =
      loc.categories?.primaryCategory?.displayName ||
      loc.categories?.primaryCategory?.name?.replace(/^gcid:/, "").replace(/_/g, " ") ||
      "Local Business";

    // Extract services
    const services: GBPServiceItem[] = [];
    if (loc.serviceItems && Array.isArray(loc.serviceItems)) {
      loc.serviceItems.forEach((si, idx) => {
        const name =
          si.freeFormServiceItem?.label?.displayName ||
          si.structuredServiceItem?.serviceTypeId?.replace(/_/g, " ") ||
          `Service ${idx + 1}`;
        const desc =
          si.freeFormServiceItem?.label?.description ||
          si.structuredServiceItem?.description ||
          "";
        const price = si.price?.units ? `${si.price.currencyCode || ""} ${si.price.units}` : undefined;
        services.push({ serviceId: `svc-${idx}`, displayName: name, description: desc, price });
      });
    }

    const regularHours = formatRegularHours(loc.regularHours);

    let verificationState = "VERIFIED";
    if (loc.metadata?.hasVoiceOfMerchant === false) {
      verificationState = "UNVERIFIED";
    } else if (loc.metadata?.hasPendingEdits) {
      verificationState = "PENDING_EDITS";
    } else if (defaultAccount?.verificationState === "UNVERIFIED") {
      verificationState = "UNVERIFIED";
    }

    return {
      id: `loc-${accId || "acc"}-${locId}`,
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
      verificationState,
      accountType: defaultAccount?.type || "PERSONAL",
      accountName: defaultAccount?.accountName || "Google Account",
      rating: 0,
      reviewCount: 0,
      photoCount: 0,
      regularHours,
      specialHours: loc.specialHours,
      services,
      attributes: [],
      performance: null,
      metadata: loc.metadata,
    };
  };

  // 3. Query locations under each account
  let locationErrors: string[] = [];
  for (const acc of accounts) {
    try {
      const accLocations = await listLocations(accessToken, acc.name);
      for (const loc of accLocations) {
        const info = parseLocation(loc, acc);
        discoveredMap.set(info.locationId, info);
      }
    } catch (e: any) {
      console.warn(`[GBP Discovery] Locations listing notice for account ${acc.name}:`, e?.message || e);
      locationErrors.push(e?.message || "Location fetch failed");
    }
  }

  const allLocations = Array.from(discoveredMap.values());

  if (allLocations.length === 0) {
    return {
      accounts,
      locations: [],
      status: "no_locations",
      errorDetails: locationErrors.length > 0 ? { message: locationErrors.join("; ") } : undefined,
    };
  }

  // 4. Enrich locations with review counts, ratings, voice of merchant, attributes, and performance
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
      } catch {}
    }

    if (item.locationId) {
      try {
        const vom = await getVoiceOfMerchantState(accessToken, item.locationId);
        item.verificationDetails = vom;
        if (vom.hasVoiceOfMerchant) {
          item.verificationState = "VERIFIED";
        } else if (vom.verifyActionRequired) {
          item.verificationState = "NEEDS_VERIFICATION";
        }
      } catch {}

      try {
        const attrs = await getLocationAttributes(accessToken, item.locationId);
        item.attributes = attrs;
      } catch {}

      try {
        const perf = await getPerformanceAnalytics(accessToken, item.locationId);
        item.performance = perf;
      } catch {}
    }
  }

  return {
    accounts,
    locations: allLocations,
    status: "success",
  };
}

/**
 * Fetch reviews for a location.
 * Supports pagination through nextPageToken.
 */
export async function listReviews(
  accessToken: string,
  accountId: string,
  locationId: string,
  pageSize: number = 50,
  pageToken?: string
): Promise<{ reviews: GBPReview[]; averageRating?: number; totalReviewCount?: number; nextPageToken?: string }> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");

  const url = new URL(
    `${GBP_V4_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/reviews`
  );
  url.searchParams.set("pageSize", String(pageSize));
  if (pageToken) url.searchParams.set("pageToken", pageToken);

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(errorText);
    } catch {}
    const msg = parsed?.error?.message || `Failed to list reviews: ${response.status}`;
    throw new GBPApiError(
      msg,
      response.status,
      errorText,
      parsed?.error?.status,
      parsed?.error?.details?.[0]?.reason
    );
  }

  const data = await response.json();
  return {
    reviews: data.reviews ?? [],
    averageRating: data.averageRating,
    totalReviewCount: data.totalReviewCount,
    nextPageToken: data.nextPageToken,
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
    `${GBP_V4_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/reviews/${cleanReviewId}/reply`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ comment: replyText }),
      signal: AbortSignal.timeout(10000),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(errorText);
    } catch {}
    const msg = parsed?.error?.message || `Failed to reply to review: ${response.status}`;
    throw new GBPApiError(
      msg,
      response.status,
      errorText,
      parsed?.error?.status,
      parsed?.error?.details?.[0]?.reason
    );
  }
}

/**
 * Delete a review reply on Google Business Profile.
 */
export async function deleteReviewReply(
  accessToken: string,
  accountId: string,
  locationId: string,
  reviewId: string
): Promise<void> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");
  const cleanReviewId = sanitizeId(reviewId, "reviews");

  const response = await fetch(
    `${GBP_V4_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/reviews/${cleanReviewId}/reply`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(8000),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(errorText);
    } catch {}
    const msg = parsed?.error?.message || `Failed to delete review reply: ${response.status}`;
    throw new GBPApiError(
      msg,
      response.status,
      errorText,
      parsed?.error?.status,
      parsed?.error?.details?.[0]?.reason
    );
  }
}

/**
 * Fetch media (photos/videos) from GBP location.
 * Supports pagination through nextPageToken.
 */
export async function listMedia(
  accessToken: string,
  accountId: string,
  locationId: string,
  pageSize: number = 100,
  pageToken?: string
): Promise<{ mediaItems: GBPMediaItem[]; totalMediaItemCount?: number; nextPageToken?: string }> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");

  const url = new URL(
    `${GBP_V4_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/media`
  );
  url.searchParams.set("pageSize", String(pageSize));
  if (pageToken) url.searchParams.set("pageToken", pageToken);

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(errorText);
    } catch {}
    const msg = parsed?.error?.message || `Failed to list media: ${response.status}`;
    throw new GBPApiError(
      msg,
      response.status,
      errorText,
      parsed?.error?.status,
      parsed?.error?.details?.[0]?.reason
    );
  }

  const data = await response.json();
  return {
    mediaItems: data.mediaItems ?? [],
    totalMediaItemCount: data.totalMediaItemCount,
    nextPageToken: data.nextPageToken,
  };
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
    `${GBP_V4_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/media`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(mediaData),
      signal: AbortSignal.timeout(12000),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(errorText);
    } catch {}
    const msg = parsed?.error?.message || `Failed to create media: ${response.status}`;
    throw new GBPApiError(
      msg,
      response.status,
      errorText,
      parsed?.error?.status,
      parsed?.error?.details?.[0]?.reason
    );
  }

  return response.json();
}

/**
 * Delete a media item from GBP location.
 */
export async function deleteMedia(
  accessToken: string,
  accountId: string,
  locationId: string,
  mediaId: string
): Promise<void> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");
  const cleanMediaId = sanitizeId(mediaId, "media");

  const response = await fetch(
    `${GBP_V4_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/media/${cleanMediaId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(8000),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(errorText);
    } catch {}
    const msg = parsed?.error?.message || `Failed to delete media item: ${response.status}`;
    throw new GBPApiError(
      msg,
      response.status,
      errorText,
      parsed?.error?.status,
      parsed?.error?.details?.[0]?.reason
    );
  }
}

/**
 * Fetch local posts from GBP location.
 * Supports pagination through nextPageToken.
 */
export async function listLocalPosts(
  accessToken: string,
  accountId: string,
  locationId: string,
  pageSize: number = 20,
  pageToken?: string
): Promise<{ localPosts: GBPLocalPost[]; nextPageToken?: string }> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");

  const url = new URL(
    `${GBP_V4_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/localPosts`
  );
  url.searchParams.set("pageSize", String(pageSize));
  if (pageToken) url.searchParams.set("pageToken", pageToken);

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(errorText);
    } catch {}
    const msg = parsed?.error?.message || `Failed to list local posts: ${response.status}`;
    throw new GBPApiError(
      msg,
      response.status,
      errorText,
      parsed?.error?.status,
      parsed?.error?.details?.[0]?.reason
    );
  }

  const data = await response.json();
  return {
    localPosts: data.localPosts ?? [],
    nextPageToken: data.nextPageToken,
  };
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
    event?: {
      title?: string;
      schedule?: {
        startDate?: { year?: number; month?: number; day?: number };
        startTime?: { hours?: number; minutes?: number };
        endDate?: { year?: number; month?: number; day?: number };
        endTime?: { hours?: number; minutes?: number };
      };
    };
    offer?: {
      couponCode?: string;
      redeemOnlineUrl?: string;
      termsConditions?: string;
    };
  }
): Promise<unknown> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");

  const response = await fetch(
    `${GBP_V4_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/localPosts`,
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
      signal: AbortSignal.timeout(12000),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(errorText);
    } catch {}
    const msg = parsed?.error?.message || `Failed to create post: ${response.status}`;
    throw new GBPApiError(
      msg,
      response.status,
      errorText,
      parsed?.error?.status,
      parsed?.error?.details?.[0]?.reason
    );
  }

  return response.json();
}

/**
 * Delete a local post on a GBP location.
 */
export async function deleteLocalPost(
  accessToken: string,
  accountId: string,
  locationId: string,
  postId: string
): Promise<void> {
  const cleanAccountId = sanitizeId(accountId, "accounts");
  const cleanLocationId = sanitizeId(locationId, "locations");
  const cleanPostId = sanitizeId(postId, "localPosts");

  const response = await fetch(
    `${GBP_V4_BASE_URL}/accounts/${cleanAccountId}/locations/${cleanLocationId}/localPosts/${cleanPostId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(8000),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(errorText);
    } catch {}
    const msg = parsed?.error?.message || `Failed to delete local post: ${response.status}`;
    throw new GBPApiError(
      msg,
      response.status,
      errorText,
      parsed?.error?.status,
      parsed?.error?.details?.[0]?.reason
    );
  }
}

/**
 * Map a GBP review to internal Review type.
 */
export function mapGBPReview(
  gbpReview: GBPReview,
  businessId: string
): Review {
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

export function isGBPConfigured(): boolean {
  const id = process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID;
  const secret =
    process.env.AUTH_GOOGLE_SECRET || process.env.GOOGLE_CLIENT_SECRET;
  return !!(id && secret && id.trim() !== "" && secret.trim() !== "");
}
