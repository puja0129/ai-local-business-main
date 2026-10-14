import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  createMedia,
  isGBPConfigured,
  sanitizeId,
} from "@/lib/google-business";
import {
  getStoredBusiness,
  getStoredMedia,
  addStoredMedia,
  deleteStoredMedia,
} from "@/lib/business-store";
import type { MediaItem } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const media = getStoredMedia(userEmail);
    const business = getStoredBusiness(userEmail);

    return NextResponse.json({
      media,
      count: media.length,
      businessId: business.id,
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
    const userEmail = session?.user?.email || undefined;
    const accessToken = (session as any)?.accessToken;
    const business = getStoredBusiness(userEmail);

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

    let publishedLiveToGoogle = false;
    let googleMediaId: string | null = null;

    if (
      accessToken &&
      isGBPConfigured() &&
      business.googleAccountId &&
      business.googleLocationId &&
      fileUrl.startsWith("http")
    ) {
      try {
        const accountId = sanitizeId(business.googleAccountId, "accounts");
        const locationId = sanitizeId(business.googleLocationId, "locations");

        const res: any = await createMedia(accessToken, accountId, locationId, {
          mediaFormat: mediaType === "VIDEO" ? "VIDEO" : "PHOTO",
          locationAssociation: { category },
          sourceUrl: fileUrl,
        });
        publishedLiveToGoogle = true;
        googleMediaId = res?.name || null;
      } catch (gbpErr: any) {
        console.warn("[API Media POST] Live GBP media upload notice:", gbpErr?.message || gbpErr);
      }
    }

    const item: MediaItem = {
      id: `media-${Date.now()}`,
      businessId: business.id,
      fileName: fileName || `Business Photo ${Date.now()}`,
      fileUrl,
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
        : "Photo added to business profile.",
    });
  } catch (error: any) {
    console.error("[API Media POST] Error:", error);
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
    if (!mediaId) {
      return NextResponse.json({ error: "Missing media id" }, { status: 400 });
    }

    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const removed = deleteStoredMedia(mediaId, userEmail);

    return NextResponse.json({ success: removed });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }
}
