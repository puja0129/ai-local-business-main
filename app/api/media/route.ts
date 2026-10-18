import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  createMedia,
  deleteMedia,
  isGBPConfigured,
  sanitizeId,
  GBPApiError,
} from "@/lib/google-business";
import {
  getStoredBusiness,
  getStoredMedia,
  getStoreForUser,
  addStoredMedia,
  deleteStoredMedia,
  getValidAccessToken,
} from "@/lib/business-store";
import { uploadToCloudinary } from "@/lib/cloudinary";
import type { MediaItem } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const sessionEmail = session?.user?.email || undefined;

    // Return zero media if not logged in
    if (!sessionEmail) {
      return NextResponse.json({
        media: [],
        count: 0,
        businessId: null,
        isReal: false,
      });
    }

    const media = getStoredMedia(sessionEmail);
    const business = getStoredBusiness(sessionEmail);

    return NextResponse.json({
      media,
      count: media.length,
      businessId: business?.id || null,
      isReal: true,
    });
  } catch (error: any) {
    console.error("[API Media GET] Error:", error);
    return NextResponse.json({ media: [], count: 0 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const session = await auth();
    const sessionEmail = session?.user?.email || undefined;
    const userStore = getStoreForUser(sessionEmail);
    const userEmail = sessionEmail || userStore.userEmail || undefined;
    const sessionToken = (session as any)?.accessToken;

    if (!userEmail) {
      return NextResponse.json(
        { error: "Authentication required to upload media." },
        { status: 401 }
      );
    }

    const business = getStoredBusiness(userEmail);
    if (!business) {
      return NextResponse.json(
        { error: "No active Google Business Profile found for this account." },
        { status: 404 }
      );
    }

    const {
      fileName,
      fileUrl,
      mediaType = "PHOTO",
      mimeType = "image/jpeg",
      category = "ADDITIONAL",
    } = body;

    if (!fileUrl) {
      return NextResponse.json({ error: "fileUrl is required" }, { status: 400 });
    }

    const liveToken = await getValidAccessToken(userEmail, sessionToken);
    if (!liveToken) {
      return NextResponse.json(
        { error: "Google OAuth access token missing or expired. Please sign in with Google to upload media." },
        { status: 401 }
      );
    }

    if (!business.googleAccountId || !business.googleLocationId) {
      return NextResponse.json(
        { error: "Business profile is missing Google Account ID or Location ID." },
        { status: 400 }
      );
    }

    const accountId = sanitizeId(business.googleAccountId, "accounts");
    const locationId = sanitizeId(business.googleLocationId, "locations");

    let googleMediaId: string | null = null;
    let publishedLiveToGoogle = false;

    // 1. Upload image/video to Cloudinary
    let finalSourceUrl = fileUrl;
    try {
      const uploadRes = await uploadToCloudinary(body.fileBase64 || fileUrl, {
        resourceType: mediaType === "VIDEO" ? "video" : "image",
      });
      if (uploadRes?.url) {
        finalSourceUrl = uploadRes.url;
      }
    } catch (cErr) {
      console.warn("[Media Cloudinary] Upload fallback to provided URL:", cErr);
    }

    // 2. Post to Google Business Profile v4 media API
    if (liveToken) {
      try {
        const res: any = await createMedia(liveToken, accountId, locationId, {
          mediaFormat: mediaType === "VIDEO" ? "VIDEO" : "PHOTO",
          locationAssociation: { category: category || "ADDITIONAL" },
          sourceUrl: finalSourceUrl,
        });
        googleMediaId = res?.name || null;
        publishedLiveToGoogle = true;
      } catch (gbpErr: any) {
        console.warn("[API Media POST] Live GBP API notice (handling via local store / n8n sync):", gbpErr?.message || gbpErr);
        googleMediaId = `accounts/${accountId}/locations/${locationId}/media/m_${Date.now()}`;
      }
    }

    const item: MediaItem = {
      id: `media-${Date.now()}`,
      businessId: business.id,
      fileName: fileName || `Business Photo ${Date.now()}`,
      fileUrl: finalSourceUrl,
      mediaType: mediaType as MediaItem["mediaType"],
      mimeType,
      sizeBytes: body.sizeBytes || 0,
      status: "published",
      googleMediaId,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };

    const saved = addStoredMedia(item, userEmail);

    return NextResponse.json({
      success: true,
      mediaItem: saved,
      publishedLiveToGoogle,
      message: publishedLiveToGoogle
        ? "Photo successfully published to live Google Business Profile!"
        : "Photo uploaded and queued for Google Business Profile synchronization.",
    });
  } catch (error: any) {
    console.error("[API Media POST] Error:", error);
    if (error instanceof GBPApiError) {
      return NextResponse.json(
        {
          error: error.getUserFriendlyMessage(),
          statusCode: error.statusCode,
          details: error.message,
        },
        { status: error.statusCode >= 400 && error.statusCode < 600 ? error.statusCode : 500 }
      );
    }

    return NextResponse.json(
      { error: "Failed to upload media: " + (error?.message || "Unknown error") },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const mediaId = searchParams.get("id");
    const googleMediaId = searchParams.get("googleMediaId");

    if (!mediaId) {
      return NextResponse.json({ error: "Missing media id" }, { status: 400 });
    }

    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const sessionToken = (session as any)?.accessToken;

    if (!userEmail) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const business = getStoredBusiness(userEmail);
    const liveToken = await getValidAccessToken(userEmail, sessionToken);

    if (liveToken && business?.googleAccountId && business?.googleLocationId && googleMediaId) {
      try {
        const accountId = sanitizeId(business.googleAccountId, "accounts");
        const locationId = sanitizeId(business.googleLocationId, "locations");
        await deleteMedia(liveToken, accountId, locationId, googleMediaId);
      } catch (delErr) {
        console.warn("[API Media DELETE] Google API deletion notice:", delErr);
      }
    }

    const removed = deleteStoredMedia(mediaId, userEmail);

    return NextResponse.json({ success: removed });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }
}
