import { NextRequest, NextResponse } from "next/server";
import { verifyCronOrSession } from "@/lib/cron-auth";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getStoredBusiness,
  getValidAccessToken,
  publishDueScheduledPosts,
  getStoreForUser,
} from "@/lib/business-store";
import { createLocalPost, sanitizeId } from "@/lib/google-business";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleScheduledPostsCron(request);
}

export async function POST(request: NextRequest) {
  return handleScheduledPostsCron(request);
}

async function handleScheduledPostsCron(request: NextRequest) {
  try {
    const authCheck = await verifyCronOrSession(request);
    if (!authCheck.authorized) {
      return NextResponse.json({ error: authCheck.reason }, { status: 401 });
    }

    const now = new Date();
    const publishedResults = [];

    // 1. Process store mode scheduled posts
    try {
      const session = await auth().catch(() => null);
      const userStore = getStoreForUser(session?.user?.email || undefined);
      const email = session?.user?.email || userStore.userEmail;
      if (email) {
        const storeRes = await publishDueScheduledPosts(email);
        if (storeRes.publishedCount > 0) {
          publishedResults.push({
            storeModeCount: storeRes.publishedCount,
            message: `Published ${storeRes.publishedCount} scheduled posts via local store.`,
          });
        }
      }
    } catch (storeErr) {
      console.warn("[Scheduled Posts Cron] Store publish notice:", storeErr);
    }

    // 2. Process database scheduled posts if DB is connected
    let scheduledPosts: any[] = [];
    try {
      scheduledPosts = await prisma.post.findMany({
        where: {
          status: "scheduled",
          scheduledFor: { lte: now },
        },
        include: { business: true },
      });
    } catch (dbErr) {
      console.warn("[Scheduled Posts Cron] DB not connected, using store mode:", dbErr);
    }

    const postsList = Array.isArray(scheduledPosts) ? scheduledPosts : [];

    for (const post of postsList) {
      let publishedOnGbp = false;
      let gbpPostId: string | null = null;
      let errorMessage: string | null = null;

      const business = post.business;
      if (business?.googleAccountId && business?.googleLocationId) {
        try {
          const token = await getValidAccessToken(business.email || "");
          if (token) {
            const accountId = sanitizeId(business.googleAccountId, "accounts");
            const locationId = sanitizeId(business.googleLocationId, "locations");

            const gbpRes = await createLocalPost(token, accountId, locationId, {
              summary: post.summary,
              topicType: (post.topicType as any) || "STANDARD",
              callToAction: post.actionUrl
                ? {
                    actionType: (post.actionType as any) || "LEARN_MORE",
                    url: post.actionUrl,
                  }
                : undefined,
              media: post.mediaUrl
                ? [{ mediaFormat: "PHOTO", sourceUrl: post.mediaUrl }]
                : undefined,
            });

            publishedOnGbp = true;
            gbpPostId = (gbpRes as any)?.name || null;
          }
        } catch (err: any) {
          console.warn("[Scheduled Posts Cron] GBP publish note:", err?.message);
          errorMessage = err?.message;
        }
      }

      const updated = await prisma.post.update({
        where: { id: post.id },
        data: {
          status: "published",
          publishedAt: now,
          googlePostId: gbpPostId,
          errorMessage,
        },
      });

      publishedResults.push({
        id: updated.id,
        summary: updated.summary.slice(0, 50),
        publishedOnGbp,
      });

      // Log in ActivityLog
      await prisma.activityLog.create({
        data: {
          businessId: post.businessId,
          action: "scheduled_post",
          entityType: "post",
          entityId: post.id,
          details: {
            publishedOnGbp,
            googlePostId: gbpPostId,
            summary: post.summary.slice(0, 80),
          },
          status: "success",
        },
      });
    }

    return NextResponse.json({
      success: true,
      publishedCount: publishedResults.length,
      posts: publishedResults,
      timestamp: now.toISOString(),
    });
  } catch (err: any) {
    console.error("[Scheduled Posts Cron Error]:", err);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
