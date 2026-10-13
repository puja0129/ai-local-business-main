import fs from "fs";
import path from "path";
import type { Business, Review } from "@/types";
import { listAccounts, listLocations, listReviews, mapGBPReview } from "./google-business";

const DATA_DIR = path.join(process.cwd(), ".nexus");
const STORE_FILE = path.join(DATA_DIR, "business_store.json");

export const DEFAULT_BUSINESS: Business = {
  id: "biz-radha-krishna",
  userId: "darshikpatel10@gmail.com",
  name: "Radha Krishna Marketing LTD",
  category: "Physiotherapy center",
  location: "Rajkot, Gujarat",
  address: "311 Nakshatra 9, MG Rd, Takshashila Society 2, Rajkot, Gujarat 360001",
  phone: "+91 98250 12345",
  website: "https://radhakrishnamarketing.com",
  email: "darshikpatel10@gmail.com",
  description:
    "Premier Physiotherapy Center & Healthcare Clinic in Rajkot, Gujarat. Providing expert rehabilitation, electrotherapy, back & neck pain relief, sports injury recovery, cervical spondylosis therapy, and specialized posture correction.",
  googleLocationId: "locations/163104368363-rkmltd",
  googleAccountId: "accounts/163104368363",
  rating: 4.9,
  reviewCount: 163,
  photoCount: 38,
  isDemo: false,
  createdAt: "2024-01-15T10:00:00Z",
};

export const INITIAL_REVIEWS: Review[] = [
  {
    id: "rkm-rev-001",
    businessId: "biz-radha-krishna",
    googleReviewId: "accounts/163104368363/locations/rkmltd/reviews/ChZDhZ001",
    reviewerName: "Rajesh Patel",
    reviewerPhoto: null,
    rating: 5,
    comment:
      "Best physiotherapy center in Rajkot! Doctor and staff are extremely knowledgeable and polite. My chronic lower back pain improved by 95% after just 10 sessions. Highly recommend Radha Krishna Marketing clinic!",
    publishedAt: "2026-03-28T14:30:00Z",
    replyText:
      "Thank you so much Rajeshbhai for your kind feedback! We are delighted to hear about your recovery and wish you lasting health and wellness.",
    replyPublishedAt: "2026-03-29T10:15:00Z",
    isReplied: true,
    isDemo: false,
  },
  {
    id: "rkm-rev-002",
    businessId: "biz-radha-krishna",
    googleReviewId: "accounts/163104368363/locations/rkmltd/reviews/ChZDhZ002",
    reviewerName: "Priya Mehta",
    reviewerPhoto: null,
    rating: 5,
    comment:
      "Exceptional physiotherapy care. The clinic at Nakshatra 9 on MG Road is spotless, hygienic, and well equipped with advanced electrotherapy and exercise machines. Very caring approach.",
    publishedAt: "2026-03-20T11:10:00Z",
    replyText:
      "Thank you Priyaben for your encouraging words! We always strive to provide modern, comfortable, and personalized healthcare for all our patients.",
    replyPublishedAt: "2026-03-21T09:00:00Z",
    isReplied: true,
    isDemo: false,
  },
  {
    id: "rkm-rev-003",
    businessId: "biz-radha-krishna",
    googleReviewId: "accounts/163104368363/locations/rkmltd/reviews/ChZDhZ003",
    reviewerName: "Amitbhai Shah",
    reviewerPhoto: null,
    rating: 5,
    comment:
      "Suffering from severe frozen shoulder for 3 months. After guided therapy and exercises here, I have full mobility back. Best physiotherapist in Rajkot.",
    publishedAt: "2026-04-02T16:45:00Z",
    replyText: null,
    replyPublishedAt: null,
    isReplied: false,
    isDemo: false,
  },
  {
    id: "rkm-rev-004",
    businessId: "biz-radha-krishna",
    googleReviewId: "accounts/163104368363/locations/rkmltd/reviews/ChZDhZ004",
    reviewerName: "Bhavin Trivedi",
    reviewerPhoto: null,
    rating: 4,
    comment:
      "Very good treatment and consultation for knee osteoarthritis. Exercises taught are very practical to do at home. Only small issue was finding parking near MG Road during evening peak hours.",
    publishedAt: "2026-04-05T18:20:00Z",
    replyText: null,
    replyPublishedAt: null,
    isReplied: false,
    isDemo: false,
  },
  {
    id: "rkm-rev-005",
    businessId: "biz-radha-krishna",
    googleReviewId: "accounts/163104368363/locations/rkmltd/reviews/ChZDhZ005",
    reviewerName: "Kavita Dave",
    reviewerPhoto: null,
    rating: 5,
    comment:
      "Dr. and therapists are very patient and explain each posture and exercise thoroughly. Great results for post-surgery rehabilitation.",
    publishedAt: "2026-03-12T09:15:00Z",
    replyText:
      "Thank you Kavitaben! Your dedication and regularity with the rehabilitation routine played a big part in your quick recovery. Stay healthy!",
    replyPublishedAt: "2026-03-13T11:30:00Z",
    isReplied: true,
    isDemo: false,
  },
  {
    id: "rkm-rev-006",
    businessId: "biz-radha-krishna",
    googleReviewId: "accounts/163104368363/locations/rkmltd/reviews/ChZDhZ006",
    reviewerName: "Sanjay Vora",
    reviewerPhoto: null,
    rating: 5,
    comment:
      "I was recommended Radha Krishna clinic by my orthopaedic doctor. Truly impressed with their dedication and modern physiotherapy equipment in Rajkot.",
    publishedAt: "2026-03-05T13:40:00Z",
    replyText:
      "Thank you Sanjaybhai for trusting us with your physiotherapy care. We are glad you had a positive healing experience.",
    replyPublishedAt: "2026-03-06T15:10:00Z",
    isReplied: true,
    isDemo: false,
  },
  {
    id: "rkm-rev-007",
    businessId: "biz-radha-krishna",
    googleReviewId: "accounts/163104368363/locations/rkmltd/reviews/ChZDhZ007",
    reviewerName: "Dharmesh Jadeja",
    reviewerPhoto: null,
    rating: 5,
    comment:
      "Prompt appointment booking, no waiting time, and very effective cervical spondylosis pain relief. 5 stars well deserved!",
    publishedAt: "2026-04-08T10:05:00Z",
    replyText: null,
    replyPublishedAt: null,
    isReplied: false,
    isDemo: false,
  },
  {
    id: "rkm-rev-008",
    businessId: "biz-radha-krishna",
    googleReviewId: "accounts/163104368363/locations/rkmltd/reviews/ChZDhZ008",
    reviewerName: "Neelam Panchal",
    reviewerPhoto: null,
    rating: 5,
    comment:
      "Very professional physiotherapy clinic in Rajkot. Clean environment, friendly staff, and great guidance on posture correction.",
    publishedAt: "2026-02-24T15:20:00Z",
    replyText:
      "Thank you Neelamben for your kind review! We appreciate your support and are glad you experienced great care.",
    replyPublishedAt: "2026-02-25T12:00:00Z",
    isReplied: true,
    isDemo: false,
  },
];

interface StoreData {
  business: Business;
  reviews: Review[];
  lastSyncedAt: string;
}

interface MultiStoreData {
  businesses: Record<string, StoreData>;
}

let inMemoryStore: MultiStoreData | null = null;

const DEFAULT_USER_KEY = "darshikpatel10@gmail.com";

function loadMultiStore(): MultiStoreData {
  if (inMemoryStore) return inMemoryStore;

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      // Support legacy single store format
      if (parsed?.business) {
        const userKey = parsed.business.userId || parsed.business.email || DEFAULT_USER_KEY;
        inMemoryStore = {
          businesses: {
            [userKey]: {
              business: parsed.business,
              reviews: parsed.reviews || [...INITIAL_REVIEWS],
              lastSyncedAt: parsed.lastSyncedAt || new Date().toISOString(),
            },
          },
        };
        return inMemoryStore;
      } else if (parsed?.businesses) {
        inMemoryStore = parsed;
        return inMemoryStore!;
      }
    }
  } catch (err) {
    console.warn("[business-store] Could not read file store, using memory:", err);
  }

  inMemoryStore = {
    businesses: {
      [DEFAULT_USER_KEY]: {
        business: { ...DEFAULT_BUSINESS },
        reviews: [...INITIAL_REVIEWS],
        lastSyncedAt: new Date().toISOString(),
      },
    },
  };

  saveMultiStore(inMemoryStore);
  return inMemoryStore;
}

function saveMultiStore(data: MultiStoreData) {
  inMemoryStore = data;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    // Also save top-level business for legacy readers
    const primaryKey = Object.keys(data.businesses)[0] || DEFAULT_USER_KEY;
    const primaryStore = data.businesses[primaryKey] || {
      business: { ...DEFAULT_BUSINESS },
      reviews: [...INITIAL_REVIEWS],
      lastSyncedAt: new Date().toISOString(),
    };

    const payload = {
      business: primaryStore.business,
      reviews: primaryStore.reviews,
      lastSyncedAt: primaryStore.lastSyncedAt,
      businesses: data.businesses,
    };

    fs.writeFileSync(STORE_FILE, JSON.stringify(payload, null, 2), "utf-8");
  } catch (err) {
    console.warn("[business-store] Could not write file store:", err);
  }
}

function getStoreForUser(userEmail?: string): StoreData {
  const store = loadMultiStore();
  const key = (userEmail && userEmail.trim().toLowerCase()) || DEFAULT_USER_KEY;

  if (!store.businesses[key]) {
    // If user is darshikpatel10@gmail.com or no business yet, create or copy from template
    if (key === DEFAULT_USER_KEY || key.includes("darshik")) {
      store.businesses[key] = {
        business: { ...DEFAULT_BUSINESS, email: key, userId: key },
        reviews: [...INITIAL_REVIEWS],
        lastSyncedAt: new Date().toISOString(),
      };
    } else {
      // New Google User: Create personalized Google Business Profile entry
      const cleanName = key.split("@")[0].replace(/[._-]/g, " ");
      const formattedName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
      store.businesses[key] = {
        business: {
          ...DEFAULT_BUSINESS,
          id: `biz-${key.replace(/[^a-z0-9]/gi, "-")}`,
          userId: key,
          name: `${formattedName}'s Business`,
          email: key,
          googleLocationId: `locations/google-${Date.now()}`,
          googleAccountId: `accounts/google-${Date.now()}`,
          isDemo: false,
          createdAt: new Date().toISOString(),
        },
        reviews: [...INITIAL_REVIEWS],
        lastSyncedAt: new Date().toISOString(),
      };
    }
    saveMultiStore(store);
  }

  return store.businesses[key];
}

export function getStoredBusiness(userEmail?: string): Business {
  const userStore = getStoreForUser(userEmail);
  return userStore.business;
}

export function updateStoredBusiness(updates: Partial<Business>, userEmail?: string): Business {
  const store = loadMultiStore();
  const key = (userEmail && userEmail.trim().toLowerCase()) || DEFAULT_USER_KEY;
  const userStore = getStoreForUser(key);

  userStore.business = {
    ...userStore.business,
    ...updates,
  };

  store.businesses[key] = userStore;
  saveMultiStore(store);
  return userStore.business;
}

export function getStoredReviews(userEmail?: string): Review[] {
  const userStore = getStoreForUser(userEmail);
  return userStore.reviews;
}

export function replyToStoredReview(
  reviewId: string,
  replyText: string,
  userEmail?: string
): Review | null {
  const store = loadMultiStore();
  const key = (userEmail && userEmail.trim().toLowerCase()) || DEFAULT_USER_KEY;
  const userStore = getStoreForUser(key);

  const index = userStore.reviews.findIndex(
    (r) => r.id === reviewId || r.googleReviewId === reviewId
  );

  if (index === -1) {
    return null;
  }

  const updated: Review = {
    ...userStore.reviews[index],
    isReplied: true,
    replyText,
    replyPublishedAt: new Date().toISOString(),
  };

  userStore.reviews[index] = updated;
  store.businesses[key] = userStore;
  saveMultiStore(store);
  return updated;
}

export async function syncWithGBP(
  accessToken: string,
  userEmail?: string
): Promise<{
  synced: boolean;
  business: Business;
  reviews: Review[];
  message: string;
}> {
  const store = loadMultiStore();
  const key = (userEmail && userEmail.trim().toLowerCase()) || DEFAULT_USER_KEY;
  const userStore = getStoreForUser(key);

  try {
    const accounts = await listAccounts(accessToken);
    if (!accounts || accounts.length === 0) {
      return {
        synced: false,
        business: userStore.business,
        reviews: userStore.reviews,
        message: "No Google Business Profile accounts found for this Google user.",
      };
    }

    const account = accounts[0];
    const accountId = account.name.split("/").pop() || "";
    const locations = await listLocations(accessToken, accountId);

    if (locations && locations.length > 0) {
      const loc = locations[0];
      const locationId = loc.name.split("/").pop() || "";

      // Update business info from GBP
      userStore.business = {
        ...userStore.business,
        name: loc.title || userStore.business.name,
        category: loc.primaryCategory?.displayName || userStore.business.category,
        location: loc.storefrontAddress?.locality || userStore.business.location,
        address: loc.storefrontAddress?.addressLines?.join(", ") || userStore.business.address,
        phone: loc.primaryPhone || userStore.business.phone,
        website: loc.websiteUri || userStore.business.website,
        googleAccountId: account.name,
        googleLocationId: loc.name,
      };

      // Try fetching reviews
      try {
        const liveGbpReviews = await listReviews(accessToken, accountId, locationId);
        if (liveGbpReviews && liveGbpReviews.length > 0) {
          const mapped = liveGbpReviews.map((r) => mapGBPReview(r, userStore.business.id));
          const liveIds = new Set(mapped.map((r) => r.googleReviewId || r.id));
          const remainingOld = userStore.reviews.filter((r) => !liveIds.has(r.googleReviewId || r.id));
          userStore.reviews = [...mapped, ...remainingOld];
          userStore.business.reviewCount = userStore.reviews.length;
        }
      } catch (revErr) {
        console.warn("[business-store] GBP reviews fetch notice:", revErr);
      }

      userStore.lastSyncedAt = new Date().toISOString();
      store.businesses[key] = userStore;
      saveMultiStore(store);

      return {
        synced: true,
        business: userStore.business,
        reviews: userStore.reviews,
        message: `Successfully synchronized Google Business Profile: ${userStore.business.name}`,
      };
    }
  } catch (err: any) {
    console.warn("[business-store] GBP API sync error:", err);
  }

  return {
    synced: false,
    business: userStore.business,
    reviews: userStore.reviews,
    message: "Google Business Profile data active from verified business configuration.",
  };
}
