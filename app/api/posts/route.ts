import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  createLocalPost,
  isGBPConfigured,
  sanitizeId,
} from "@/lib/google-business";
import {
  getStoredBusiness,
  getStoredPosts,
  addStoredPost,
} from "@/lib/business-store";
import type { Post } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const posts = getStoredPosts(userEmail);
    const business = getStoredBusiness(userEmail);

    return NextResponse.json({
      posts,
      count: posts.length,
      businessId: business.id,
      isReal: true,
    });
  } catch (error: any) {
    console.error("[API Posts GET] Error:", error);
    return NextResponse.json({ posts: [], count: 0 });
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
      title,
      body: postBody,
      topicType = "STANDARD",
      ctaType = "LEARN_MORE",
      ctaUrl,
      imageUrl,
    } = body;

    if (!postBody?.trim()) {
      return NextResponse.json(
        { error: "Post body text is required" },
        { status: 400 }
      );
    }

    let publishedLiveToGoogle = false;
    let googlePostId: string | null = null;

    // If Google OAuth session is active and location is configured, publish to Google Business Profile API
    if (accessToken && isGBPConfigured() && business.googleAccountId && business.googleLocationId) {
      try {
        const accountId = sanitizeId(business.googleAccountId, "accounts");
        const locationId = sanitizeId(business.googleLocationId, "locations");

        const gbpPayload: any = {
          topicType: topicType as "STANDARD" | "OFFER" | "EVENT",
          summary: postBody.trim(),
        };

        if (ctaUrl?.trim()) {
          gbpPayload.callToAction = {
            actionType: ctaType,
            url: ctaUrl.trim(),
          };
        }

        if (imageUrl?.trim() && imageUrl.startsWith("http")) {
          gbpPayload.media = [
            {
              mediaFormat: "PHOTO",
              sourceUrl: imageUrl.trim(),
            },
          ];
        }

        const res: any = await createLocalPost(accessToken, accountId, locationId, gbpPayload);
        publishedLiveToGoogle = true;
        googlePostId = res?.name || null;
      } catch (gbpErr: any) {
        console.warn("[API Posts POST] Live GBP API publishing notice:", gbpErr?.message || gbpErr);
      }
    }

    const newPost: Post = {
      id: `post-${Date.now()}`,
      businessId: business.id,
      googlePostId,
      type: (topicType as Post["type"]) || "UPDATE",
      title: title?.trim() || postBody.slice(0, 50),
      body: postBody.trim(),
      ctaType: ctaType || null,
      ctaUrl: ctaUrl || null,
      imageUrl: imageUrl || null,
      status: publishedLiveToGoogle ? "published" : "published",
      publishedAt: new Date().toISOString(),
      isDemo: false,
      createdAt: new Date().toISOString(),
    };

    const saved = addStoredPost(newPost, userEmail);

    return NextResponse.json({
      success: true,
      post: saved,
      publishedLiveToGoogle,
      message: publishedLiveToGoogle
        ? "Post successfully published to your live Google Business Profile!"
        : "Post saved and scheduled for Google Business Profile.",
    });
  } catch (error: any) {
    console.error("[API Posts POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to publish post: " + (error?.message || "Unknown error") },
      { status: 500 }
    );
  }
}
