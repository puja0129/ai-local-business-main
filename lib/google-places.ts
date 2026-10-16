/**
 * Google Places API (New) Client using Google Cloud API Key
 * Provides direct retrieval of real Google Maps business profiles, real reviews,
 * real ratings, and real photos without OAuth access token restrictions.
 */

export interface GooglePlaceDetails {
  id: string;
  name: string;
  formattedAddress?: string;
  nationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  regularOpeningHours?: any;
  photos?: Array<{
    name: string;
    widthPx: number;
    heightPx: number;
    authorAttributions?: any[];
  }>;
  reviews?: Array<{
    name: string;
    relativePublishTimeDescription?: string;
    rating: number;
    text?: { text: string };
    authorAttribution?: {
      displayName: string;
      uri?: string;
      photoUri?: string;
    };
    publishTime?: string;
  }>;
}

export function getGoogleApiKey(): string {
  return (
    process.env.GOOGLE_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    ""
  );
}

export async function searchPlaceByText(
  query: string,
  apiKey?: string
): Promise<GooglePlaceDetails | null> {
  const key = apiKey || getGoogleApiKey();
  if (!key) {
    console.warn("[Google Places] No GOOGLE_API_KEY configured.");
    return null;
  }

  try {
    const url = "https://places.googleapis.com/v1/places:searchText";
    const fieldMask = [
      "places.id",
      "places.displayName",
      "places.formattedAddress",
      "places.nationalPhoneNumber",
      "places.websiteUri",
      "places.rating",
      "places.userRatingCount",
      "places.regularOpeningHours",
      "places.photos",
      "places.reviews",
    ].join(",");

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": fieldMask,
      },
      body: JSON.stringify({ textQuery: query }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.warn("[Google Places] Search failed:", res.status, err);
      return null;
    }

    const data = await res.json();
    const place = data?.places?.[0];
    if (!place) return null;

    return {
      id: place.id,
      name: place.displayName?.text || query,
      formattedAddress: place.formattedAddress,
      nationalPhoneNumber: place.nationalPhoneNumber,
      websiteUri: place.websiteUri,
      rating: place.rating,
      userRatingCount: place.userRatingCount,
      regularOpeningHours: place.regularOpeningHours,
      photos: place.photos || [],
      reviews: place.reviews || [],
    };
  } catch (err) {
    console.warn("[Google Places] Error fetching place:", err);
    return null;
  }
}
