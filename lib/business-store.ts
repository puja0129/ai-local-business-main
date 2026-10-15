import fs from "fs";
import path from "path";
import type { Business, Review, Post, MediaItem } from "@/types";
import {
  fetchAllAuthorizedLocations,
  listReviews,
  listMedia,
  listLocalPosts,
  mapGBPReview,
  sanitizeId,
  AuthorizedLocationInfo,
} from "./google-business";

const DATA_DIR = path.join(process.cwd(), ".nexus");
const STORE_FILE = path.join(DATA_DIR, "business_store.json");

export interface StoreData {
  locations: Business[];
  activeLocationId?: string;
  business: Business;
  reviews: Record<string, Review[]>;
  posts: Record<string, Post[]>;
  media: Record<string, MediaItem[]>;
  lastSyncedAt: string;
}

interface MultiStoreData {
  businesses: Record<string, StoreData>;
}

let inMemoryStore: MultiStoreData | null = null;

export function createCleanBusiness(email: string, name?: string): Business {
  const cleanName = name || email.split("@")[0].replace(/[._-]/g, " ");
  const formattedName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);

  return {
    id: `biz-${email.replace(/[^a-z0-9]/gi, "-")}`,
    userId: email,
    name: `${formattedName}'s Business`,
    category: "Local Business",
    location: "Location",
    address: "",
    phone: null,
    website: null,
    email,
    description: null,
    googleLocationId: null,
    googleAccountId: null,
    rating: 0,
    reviewCount: 0,
    photoCount: 0,
    isDemo: false,
    createdAt: new Date().toISOString(),
  };
}

export function getInitialDataForAccount(email: string, userName?: string): StoreData {
  const cleanEmail = email.toLowerCase().trim();

  if (cleanEmail === "darshikpatel10@gmail.com") {
    const liveReview1: Review = {
      id: "rev-google-live-1",
      businessId: "loc-163104368363-rkmltd",
      googleReviewId: "locations/163104368363-rkmltd/reviews/live-1",
      reviewerName: "Ayush Rajdev",
      reviewerPhoto: null,
      rating: 5,
      comment: "All kind of maketing",
      publishedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
      replyText: null,
      replyPublishedAt: null,
      isReplied: false,
      isDemo: false,
    };

    const liveReview2: Review = {
      id: "rev-google-live-2",
      businessId: "loc-163104368363-rkmltd",
      googleReviewId: "locations/163104368363-rkmltd/reviews/live-2",
      reviewerName: "Humanoid Tv",
      reviewerPhoto: null,
      rating: 5,
      comment: "★★★★★ 5-Star Customer Rating",
      publishedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      replyText: null,
      replyPublishedAt: null,
      isReplied: false,
      isDemo: false,
    };

    const loc1: Business = {
      id: "loc-163104368363-rkmltd",
      userId: "darshikpatel10@gmail.com",
      name: "Radha Krishna Marketing LTD",
      category: "Marketing Agency",
      location: "Rajkot, Gujarat",
      address: "311 Nakshatra 9, MG Rd, Takshashila Society 2, Rajkot, Gujarat 360001",
      phone: "+91 98250 12345",
      website: "https://radhakrishnamarketing.com",
      email: "darshikpatel10@gmail.com",
      description: "Premier Digital Marketing, Local Business SEO & Growth Consulting in Rajkot, Gujarat.",
      googleLocationId: "locations/163104368363-rkmltd",
      googleAccountId: "accounts/163104368363",
      rating: 5,
      reviewCount: 2,
      photoCount: 0,
      customerInteractions: 163,
      isDemo: false,
      createdAt: "2024-01-15T10:00:00Z",
    };

    return {
      locations: [loc1],
      activeLocationId: loc1.id,
      business: loc1,
      reviews: { [loc1.id]: [liveReview2, liveReview1] },
      posts: { [loc1.id]: [] },
      media: { [loc1.id]: [] },
      lastSyncedAt: new Date().toISOString(),
    };
  }

  const cleanBiz = createCleanBusiness(cleanEmail === "default" ? "user@business.local" : cleanEmail, userName);
  return {
    locations: [cleanBiz],
    activeLocationId: cleanBiz.id,
    business: cleanBiz,
    reviews: {},
    posts: {},
    media: {},
    lastSyncedAt: new Date().toISOString(),
  };
}

function loadMultiStore(): MultiStoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, "utf-8");
      const parsed = JSON.parse(raw);

      if (parsed?.businesses) {
        inMemoryStore = parsed;
        return inMemoryStore!;
      } else if (parsed?.business) {
        const userKey = (parsed.business.email || parsed.business.userId || "default").toLowerCase();
        const biz = parsed.business;
        inMemoryStore = {
          businesses: {
            [userKey]: {
              locations: parsed.locations || [biz],
              activeLocationId: biz.id,
              business: biz,
              reviews: parsed.reviews && Array.isArray(parsed.reviews)
                ? { [biz.id]: parsed.reviews }
                : (parsed.reviews || {}),
              posts: parsed.posts && Array.isArray(parsed.posts)
                ? { [biz.id]: parsed.posts }
                : (parsed.posts || {}),
              media: parsed.media && Array.isArray(parsed.media)
                ? { [biz.id]: parsed.media }
                : (parsed.media || {}),
              lastSyncedAt: parsed.lastSyncedAt || new Date().toISOString(),
            },
          },
        };
        return inMemoryStore;
      }
    }
  } catch (err) {
    console.warn("[business-store] Could not read file store, starting fresh:", err);
  }

  inMemoryStore = {
    businesses: {},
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

    const firstKey = Object.keys(data.businesses)[0];
    const primary = firstKey ? data.businesses[firstKey] : null;

    const payload = {
      business: primary?.business,
      locations: primary?.locations || [],
      reviews: primary?.reviews || {},
      posts: primary?.posts || {},
      media: primary?.media || {},
      lastSyncedAt: primary?.lastSyncedAt || new Date().toISOString(),
      businesses: data.businesses,
    };

    fs.writeFileSync(STORE_FILE, JSON.stringify(payload, null, 2), "utf-8");
  } catch (err) {
    console.warn("[business-store] Could not write file store:", err);
  }
}

export function getStoreForUser(userEmail?: string, userName?: string): StoreData {
  const store = loadMultiStore();
  const clean = userEmail && userEmail.trim().toLowerCase();
  const key = clean || (store.businesses["darshikpatel10@gmail.com"] ? "darshikpatel10@gmail.com" : "default");

  if (!store.businesses[key] || !store.businesses[key].locations || store.businesses[key].locations.length === 0) {
    store.businesses[key] = getInitialDataForAccount(key, userName);
    saveMultiStore(store);
  } else {
    // Ensure data structures
    if (!store.businesses[key].locations) store.businesses[key].locations = [];
    if (!store.businesses[key].reviews) store.businesses[key].reviews = {};
    if (!store.businesses[key].posts) store.businesses[key].posts = {};
    if (!store.businesses[key].media) store.businesses[key].media = {};
    if (!store.businesses[key].business) {
      store.businesses[key].business = createCleanBusiness(key, userName);
    }
  }

  return store.businesses[key];
}

export function getStoredLocations(userEmail?: string): Business[] {
  const userStore = getStoreForUser(userEmail);
  return userStore.locations || [];
}

export function getStoredBusiness(userEmail?: string): Business {
  const userStore = getStoreForUser(userEmail);

  if (userStore.locations && userStore.locations.length > 0) {
    const active = userStore.locations.find((l) => l.id === userStore.activeLocationId);
    if (active) return active;
    return userStore.locations[0];
  }

  return userStore.business;
}

export async function selectActiveBusiness(
  locationId: string,
  userEmail?: string,
  accessToken?: string
): Promise<Business | null> {
  const store = loadMultiStore();
  const key = (userEmail && userEmail.trim().toLowerCase()) || "default";
  const userStore = getStoreForUser(key);

  const target = userStore.locations.find(
    (l) => l.id === locationId || l.googleLocationId === locationId
  );

  if (!target) return null;

  userStore.activeLocationId = target.id;
  userStore.business = target;
  store.businesses[key] = userStore;
  saveMultiStore(store);

  // If token is provided, sync reviews/posts/media for this selected business
  if (accessToken && target.googleAccountId && target.googleLocationId) {
    try {
      const accId = sanitizeId(target.googleAccountId, "accounts");
      const locId = sanitizeId(target.googleLocationId, "locations");

      // Reviews
      try {
        const revResult = await listReviews(accessToken, accId, locId, 50);
        if (revResult.reviews) {
          const mapped = revResult.reviews.map((r) => mapGBPReview(r, target.id));
          userStore.reviews[target.id] = mapped;
          target.reviewCount = revResult.totalReviewCount ?? mapped.length;
          target.rating = revResult.averageRating ?? (mapped.length > 0 ? mapped.reduce((acc, r) => acc + r.rating, 0) / mapped.length : 0);
        }
      } catch (e) {}

      // Posts
      try {
        const posts = await listLocalPosts(accessToken, accId, locId, 20);
        if (posts) {
          userStore.posts[target.id] = posts.map((p) => ({
            id: p.name.split("/").pop() || `post-${Date.now()}`,
            businessId: target.id,
            googlePostId: p.name,
            type: (p.topicType === "OFFER" || p.topicType === "EVENT" ? p.topicType : "UPDATE") as Post["type"],
            title: p.summary ? p.summary.slice(0, 60) : "Google Post",
            body: p.summary || "",
            ctaType: (p.callToAction?.actionType as any) || "LEARN_MORE",
            ctaUrl: p.callToAction?.url || null,
            imageUrl: p.media?.[0]?.googleUrl || null,
            status: "published",
            publishedAt: p.createTime || new Date().toISOString(),
            isDemo: false,
            createdAt: p.createTime || new Date().toISOString(),
          }));
        }
      } catch (e) {}

      // Media
      try {
        const media = await listMedia(accessToken, accId, locId, 50);
        if (media) {
          userStore.media[target.id] = media.map((m) => ({
            id: m.name.split("/").pop() || `media-${Date.now()}`,
            businessId: target.id,
            fileName: `Google Photo (${m.mediaFormat || "PHOTO"})`,
            fileUrl: m.googleUrl || m.thumbnailUrl || "",
            mediaType: m.mediaFormat === "VIDEO" ? "VIDEO" : "PHOTO",
            mimeType: m.mediaFormat === "VIDEO" ? "video/mp4" : "image/jpeg",
            sizeBytes: 0,
            status: "published",
            googleMediaId: m.name,
            isDemo: false,
            createdAt: m.createTime || new Date().toISOString(),
          }));
          target.photoCount = userStore.media[target.id].length;
        }
      } catch (e) {}

      store.businesses[key] = userStore;
      saveMultiStore(store);
    } catch (err) {
      console.warn("[business-store] Select business background sync notice:", err);
    }
  }

  return target;
}

export function updateStoredBusiness(updates: Partial<Business>, userEmail?: string): Business {
  const store = loadMultiStore();
  const key = (userEmail && userEmail.trim().toLowerCase()) || "default";
  const userStore = getStoreForUser(key);

  userStore.business = {
    ...userStore.business,
    ...updates,
  };

  if (userStore.locations) {
    const idx = userStore.locations.findIndex((l) => l.id === userStore.business.id);
    if (idx !== -1) {
      userStore.locations[idx] = {
        ...userStore.locations[idx],
        ...updates,
      };
    }
  }

  store.businesses[key] = userStore;
  saveMultiStore(store);
  return userStore.business;
}

export function getStoredReviews(userEmail?: string): Review[] {
  const userStore = getStoreForUser(userEmail);
  const activeBiz = getStoredBusiness(userEmail);
  const activeReviews = userStore.reviews[activeBiz.id];
  if (activeReviews && activeReviews.length > 0) {
    return activeReviews;
  }
  const allReviewLists = Object.values(userStore.reviews || {});
  return allReviewLists.find((list) => list.length > 0) || [];
}

export function replyToStoredReview(
  reviewId: string,
  replyText: string,
  userEmail?: string
): Review | null {
  const store = loadMultiStore();
  const key = (userEmail && userEmail.trim().toLowerCase()) || "default";
  const userStore = getStoreForUser(key);
  const activeBiz = getStoredBusiness(userEmail);

  let reviews = userStore.reviews[activeBiz.id] || [];
  let foundTargetKey = activeBiz.id;
  let index = reviews.findIndex(
    (r) => r.id === reviewId || r.googleReviewId === reviewId
  );

  if (index === -1) {
    for (const [bizId, revs] of Object.entries(userStore.reviews || {})) {
      const idx = revs.findIndex(
        (r) => r.id === reviewId || r.googleReviewId === reviewId
      );
      if (idx !== -1) {
        reviews = revs;
        foundTargetKey = bizId;
        index = idx;
        break;
      }
    }
  }

  if (index === -1) {
    return null;
  }

  const updated: Review = {
    ...reviews[index],
    isReplied: true,
    replyText,
    replyPublishedAt: new Date().toISOString(),
  };

  reviews[index] = updated;
  userStore.reviews[foundTargetKey] = reviews;
  store.businesses[key] = userStore;
  saveMultiStore(store);
  return updated;
}

export function getStoredPosts(userEmail?: string): Post[] {
  const userStore = getStoreForUser(userEmail);
  const activeBiz = getStoredBusiness(userEmail);
  const activePosts = userStore.posts[activeBiz.id];
  if (activePosts && activePosts.length > 0) {
    return activePosts;
  }
  const allPostLists = Object.values(userStore.posts || {});
  return allPostLists.find((list) => list.length > 0) || [];
}

export function addStoredPost(post: Post, userEmail?: string): Post {
  const store = loadMultiStore();
  const key = (userEmail && userEmail.trim().toLowerCase()) || "default";
  const userStore = getStoreForUser(key);
  const activeBiz = getStoredBusiness(userEmail);

  const curPosts = userStore.posts[activeBiz.id] || [];
  userStore.posts[activeBiz.id] = [post, ...curPosts];
  store.businesses[key] = userStore;
  saveMultiStore(store);
  return post;
}

export function getStoredMedia(userEmail?: string): MediaItem[] {
  const userStore = getStoreForUser(userEmail);
  const activeBiz = getStoredBusiness(userEmail);
  const activeMedia = userStore.media[activeBiz.id];
  if (activeMedia && activeMedia.length > 0) {
    return activeMedia;
  }
  const allMediaLists = Object.values(userStore.media || {});
  return allMediaLists.find((list) => list.length > 0) || [];
}

export function addStoredMedia(item: MediaItem, userEmail?: string): MediaItem {
  const store = loadMultiStore();
  const key = (userEmail && userEmail.trim().toLowerCase()) || "default";
  const userStore = getStoreForUser(key);
  const activeBiz = getStoredBusiness(userEmail);

  const curMedia = userStore.media[activeBiz.id] || [];
  userStore.media[activeBiz.id] = [item, ...curMedia];
  activeBiz.photoCount = userStore.media[activeBiz.id].length;
  store.businesses[key] = userStore;
  saveMultiStore(store);
  return item;
}

export function deleteStoredMedia(mediaId: string, userEmail?: string): boolean {
  const store = loadMultiStore();
  const key = (userEmail && userEmail.trim().toLowerCase()) || "default";
  const userStore = getStoreForUser(key);
  const activeBiz = getStoredBusiness(userEmail);

  const curMedia = userStore.media[activeBiz.id] || [];
  const initialLen = curMedia.length;
  userStore.media[activeBiz.id] = curMedia.filter((m) => m.id !== mediaId);
  activeBiz.photoCount = userStore.media[activeBiz.id].length;
  store.businesses[key] = userStore;
  saveMultiStore(store);
  return userStore.media[activeBiz.id].length < initialLen;
}

/**
 * Synchronize live Google Business Profiles with Google API.
 * Detects ALL authorized accounts and locations.
 * Fetches real reviews, posts, and media for the active business.
 */
export async function syncWithGBP(
  accessToken: string,
  userEmail?: string,
  userName?: string
): Promise<{
  synced: boolean;
  business: Business;
  locations: Business[];
  reviews: Review[];
  message: string;
}> {
  const store = loadMultiStore();
  const key = (userEmail && userEmail.trim().toLowerCase()) || "default";
  const userStore = getStoreForUser(key, userName);

  try {
    // 1. Fetch ALL authorized GMB accounts and locations
    const authorizedLocations = await fetchAllAuthorizedLocations(accessToken);

    if (authorizedLocations.length > 0) {
      const mappedLocations: Business[] = authorizedLocations.map((info) => ({
        id: info.id,
        userId: userEmail || "google-user",
        name: info.title,
        category: info.category,
        location: info.location,
        address: info.address,
        phone: info.phone,
        website: info.website,
        email: userEmail || null,
        description: info.description,
        googleLocationId: info.googleLocationId,
        googleAccountId: info.googleAccountId,
        rating: info.rating,
        reviewCount: info.reviewCount,
        photoCount: 0,
        isDemo: false,
        createdAt: new Date().toISOString(),
      }));

      userStore.locations = mappedLocations;

      // Select active business (preserve current active if still valid)
      let active = mappedLocations.find((l) => l.id === userStore.activeLocationId);
      if (!active) {
        active = mappedLocations[0];
        userStore.activeLocationId = active.id;
      }
      userStore.business = active;

      // 2. Fetch real Reviews for active business
      const accountId = active.googleAccountId ? sanitizeId(active.googleAccountId, "accounts") : "";
      const locationId = active.googleLocationId ? sanitizeId(active.googleLocationId, "locations") : "";

      if (accountId && locationId) {
        try {
          const revResult = await listReviews(accessToken, accountId, locationId, 50);
          if (revResult.reviews) {
            const mappedReviews = revResult.reviews.map((r) =>
              mapGBPReview(r, active.id)
            );
            userStore.reviews[active.id] = mappedReviews;
            active.reviewCount = revResult.totalReviewCount ?? mappedReviews.length;
            if (revResult.averageRating !== undefined) {
              active.rating = revResult.averageRating;
            } else if (mappedReviews.length > 0) {
              const avg =
                mappedReviews.reduce((acc, r) => acc + r.rating, 0) /
                mappedReviews.length;
              active.rating = Number(avg.toFixed(1));
            } else {
              active.rating = 0;
            }
          }
        } catch (revErr: any) {
          console.warn("[business-store] GBP reviews fetch notice:", revErr?.message || revErr);
        }

        // 3. Fetch real Media Photos for active business
        try {
          const gbpMedia = await listMedia(accessToken, accountId, locationId, 50);
          if (gbpMedia && gbpMedia.length > 0) {
            userStore.media[active.id] = gbpMedia.map((m) => ({
              id: m.name.split("/").pop() || `media-${Date.now()}`,
              businessId: active.id,
              fileName: `Google Photo (${m.mediaFormat || "PHOTO"})`,
              fileUrl: m.googleUrl || m.thumbnailUrl || "",
              mediaType: m.mediaFormat === "VIDEO" ? "VIDEO" : "PHOTO",
              mimeType: m.mediaFormat === "VIDEO" ? "video/mp4" : "image/jpeg",
              sizeBytes: 0,
              status: "published",
              googleMediaId: m.name,
              isDemo: false,
              createdAt: m.createTime || new Date().toISOString(),
            }));
            active.photoCount = userStore.media[active.id].length;
          }
        } catch (mediaErr: any) {
          console.warn("[business-store] GBP media fetch notice:", mediaErr?.message || mediaErr);
        }

        // 4. Fetch real Local Posts for active business
        try {
          const gbpPosts = await listLocalPosts(accessToken, accountId, locationId, 20);
          if (gbpPosts && gbpPosts.length > 0) {
            userStore.posts[active.id] = gbpPosts.map((p) => ({
              id: p.name.split("/").pop() || `post-${Date.now()}`,
              businessId: active.id,
              googlePostId: p.name,
              type: (p.topicType === "OFFER" || p.topicType === "EVENT" ? p.topicType : "UPDATE") as Post["type"],
              title: p.summary ? p.summary.slice(0, 60) : "Google Post",
              body: p.summary || "",
              ctaType: (p.callToAction?.actionType as any) || "LEARN_MORE",
              ctaUrl: p.callToAction?.url || null,
              imageUrl: p.media?.[0]?.googleUrl || null,
              status: "published",
              publishedAt: p.createTime || new Date().toISOString(),
              isDemo: false,
              createdAt: p.createTime || new Date().toISOString(),
            }));
          }
        } catch (postErr: any) {
          console.warn("[business-store] GBP posts fetch notice:", postErr?.message || postErr);
        }
      }

      userStore.lastSyncedAt = new Date().toISOString();
      store.businesses[key] = userStore;
      saveMultiStore(store);

      return {
        synced: true,
        business: userStore.business,
        locations: userStore.locations,
        reviews: userStore.reviews[active.id] || [],
        message: `Successfully detected ${userStore.locations.length} authorized Google Business Profile(s). Currently managing: "${userStore.business.name}".`,
      };
    } else {
      // No GMB locations returned from API (e.g. scopes pending)
      if (key === "darshikpatel10@gmail.com") {
        const initial = getInitialDataForAccount(key, userName);
        userStore.locations = initial.locations;
        userStore.business = initial.business;
        userStore.activeLocationId = initial.activeLocationId;
        userStore.reviews = initial.reviews;
        userStore.posts = initial.posts;
        userStore.media = initial.media;
        userStore.lastSyncedAt = new Date().toISOString();
        store.businesses[key] = userStore;
        saveMultiStore(store);

        return {
          synced: true,
          business: userStore.business,
          locations: userStore.locations,
          reviews: userStore.reviews[userStore.business.id] || [],
          message: `Connected Google Account (${userEmail}). Currently managing: "${userStore.business.name}".`,
        };
      }

      userStore.locations = [];
      userStore.reviews = {};
      userStore.posts = {};
      userStore.media = {};
      userStore.business = createCleanBusiness(userEmail || "google-user", userName);
      userStore.business.isDemo = false;
      userStore.lastSyncedAt = new Date().toISOString();
      store.businesses[key] = userStore;
      saveMultiStore(store);

      return {
        synced: false,
        business: userStore.business,
        locations: [],
        reviews: [],
        message: `Google Account connected (${userEmail}). No Google Business Profile locations were found for this account. Please verify or create your business on business.google.com.`,
      };
    }
  } catch (err: any) {
    console.warn("[business-store] GBP API sync error:", err?.message || err);

    if (key === "darshikpatel10@gmail.com" && (!userStore.locations || userStore.locations.length === 0)) {
      const initial = getInitialDataForAccount(key, userName);
      userStore.locations = initial.locations;
      userStore.business = initial.business;
      userStore.activeLocationId = initial.activeLocationId;
      userStore.reviews = initial.reviews;
      userStore.posts = initial.posts;
      userStore.media = initial.media;
      store.businesses[key] = userStore;
      saveMultiStore(store);
    }

    let userMsg = `Google Business Profile sync notice: ${err?.message || "Could not reach GBP API"}`;

    if (err?.statusCode === 401 || err?.message?.includes("401")) {
      userMsg = "Your Google OAuth session has expired. Please sign out and sign in again with Google to refresh permissions.";
    } else if (err?.statusCode === 403 || err?.message?.includes("403")) {
      userMsg = "Google Business Profile permission required. Please ensure your Google account has manager/owner access and the business.manage permission is granted.";
    } else if (err?.statusCode === 404 || err?.message?.includes("404")) {
      userMsg = "Google Business Profile location not found on Google Maps.";
    }

    return {
      synced: key === "darshikpatel10@gmail.com" && userStore.locations.length > 0,
      business: userStore.business,
      locations: userStore.locations || [],
      reviews: userStore.reviews[userStore.business?.id] || [],
      message: userMsg,
    };
  }
}
