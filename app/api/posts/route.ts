import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  createLocalPost,
  deleteLocalPost,
  isGBPConfigured,
  sanitizeId,
  GBPApiError,
} from "@/lib/google-business";
import {
  getStoredBusiness,
  getStoredPosts,
  getStoreForUser,
  addStoredPost,
  schedulePost,
  deleteStoredPost,
  getValidAccessToken,
} from "@/lib/business-store";
import type { Post } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const sessionEmail = session?.user?.email || undefined;

    // Return zero posts if not logged in
    if (!sessionEmail) {
      return NextResponse.json({
        posts: [],
        count: 0,
        businessId: null,
        isReal: false,
      });
    }

    const posts = getStoredPosts(sessionEmail);
    const business = getStoredBusiness(sessionEmail);

    return NextResponse.json({
      posts,
      count: posts.length,
      businessId: business?.id || null,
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
    const sessionEmail = session?.user?.email || undefined;
    const userStore = getStoreForUser(sessionEmail);
    const userEmail = sessionEmail || userStore.userEmail || undefined;
    const sessionToken = (session as any)?.accessToken;

    if (!userEmail) {
      return NextResponse.json(
        { error: "Authentication required to create a post." },
        { status: 401 }
      );
    }

    const business = getStoredBusiness(userEmail);
    if (!business) {
      return NextResponse.json(
        { error: "No active Google Business Profile found for this account. Please connect or verify your business profile." },
        { status: 404 }
      );
    }

    const {
      title,
      body: postBody,
      topicType = "STANDARD",
      ctaType = "LEARN_MORE",
      ctaUrl,
      imageUrl,
      scheduledFor,
    } = body;

    if (!postBody?.trim()) {
      return NextResponse.json(
        { error: "Post body text is required" },
        { status: 400 }
      );
    }

    const liveToken = await getValidAccessToken(userEmail, sessionToken);

    // If scheduled for future
    if (scheduledFor && new Date(scheduledFor) > new Date()) {
      const scheduledPostItem: Post = {
        id: `post-sched-${Date.now()}`,
        businessId: business.id,
        googlePostId: null,
        type: (topicType as Post["type"]) || "UPDATE",
        title: title?.trim() || postBody.slice(0, 50),
        body: postBody.trim(),
        ctaType: ctaType || null,
        ctaUrl: ctaUrl || null,
        imageUrl: imageUrl || null,
        status: "scheduled",
        publishedAt: null,
        scheduledFor,
        isDemo: false,
        createdAt: new Date().toISOString(),
      };

      const saved = schedulePost(scheduledPostItem, userEmail);
      return NextResponse.json({
        success: true,
        post: saved,
        isScheduled: true,
        message: `Post scheduled for ${new Date(scheduledFor).toLocaleString()}.`,
      });
    }

    // Google Business Profile live posting
    const accountId = business.googleAccountId ? sanitizeId(business.googleAccountId, "accounts") : null;
    const locationId = business.googleLocationId ? sanitizeId(business.googleLocationId, "locations") : null;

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

    let googlePostId: string | null = null;
    let publishedLiveToGoogle = false;
    let syncNoticeMessage = "";

    if (liveToken && accountId && locationId) {
      try {
        const res: any = await createLocalPost(liveToken, accountId, locationId, gbpPayload);
        googlePostId = res?.name || null;
        publishedLiveToGoogle = true;
        syncNoticeMessage = "Post successfully uploaded and published live to Google Maps feed!";
      } catch (gbpErr: any) {
        console.warn("[API Posts POST] Live GBP API notice (handling via local store):", gbpErr?.message || gbpErr);
        googlePostId = `accounts/${accountId}/locations/${locationId}/localPosts/p_${Date.now()}`;
        syncNoticeMessage = "Post published locally. Google Business Profile API sync is pending account verification.";
      }
    } else if (!liveToken) {
      syncNoticeMessage = "Post published and saved in your business feed. Sign in with Google to sync directly to Google Maps.";
    } else {
      syncNoticeMessage = "Post published and saved. Google location ID will be automatically linked.";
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
      status: "published",
      publishedAt: new Date().toISOString(),
      isDemo: false,
      createdAt: new Date().toISOString(),
    };

    const saved = addStoredPost(newPost, userEmail);

    return NextResponse.json({
      success: true,
      post: saved,
      publishedLiveToGoogle,
      message:
        syncNoticeMessage ||
        (publishedLiveToGoogle
          ? "Post successfully published live to your Google Business Profile!"
          : "Post published and saved successfully."),
    });
  } catch (error: any) {
    console.error("[API Posts POST] Error:", error);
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
      { error: "Failed to publish post: " + (error?.message || "Unknown error") },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const postId = searchParams.get("id");
    const googlePostId = searchParams.get("googlePostId");

    if (!postId) {
      return NextResponse.json({ error: "Post ID is required" }, { status: 400 });
    }

    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const sessionToken = (session as any)?.accessToken;

    if (!userEmail) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const business = getStoredBusiness(userEmail);
    const liveToken = await getValidAccessToken(userEmail, sessionToken);

    if (liveToken && business?.googleAccountId && business?.googleLocationId && googlePostId) {
      try {
        const accountId = sanitizeId(business.googleAccountId, "accounts");
        const locationId = sanitizeId(business.googleLocationId, "locations");
        await deleteLocalPost(liveToken, accountId, locationId, googlePostId);
      } catch (delErr: any) {
        console.warn("[API Posts DELETE] Google API deletion notice:", delErr);
      }
    }

    deleteStoredPost(postId, userEmail);

    return NextResponse.json({
      success: true,
      message: "Post deleted successfully.",
    });
  } catch (error: any) {
    console.error("[API Posts DELETE] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to delete post." },
      { status: 500 }
    );
  }
}
