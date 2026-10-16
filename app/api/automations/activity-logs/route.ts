import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getStoredBusiness } from "@/lib/business-store";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    const businessId = business?.id || "default";

    // 1. Fetch real Activity Logs from Prisma
    const logs = await prisma.activityLog.findMany({
      where: {
        OR: [{ businessId }, { businessId: null }],
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    // 2. Fetch or default the 6 core cron toggles
    const toggles = [
      {
        id: "cron_auto_reply",
        action: "auto_reply",
        name: "AI Auto Review Reply",
        description: "Automatically analyzes incoming Google reviews and drafts/publishes customized AI responses.",
        endpoint: "/api/cron/auto-reply",
        schedule: "Every 15 minutes",
        enabled: true,
      },
      {
        id: "cron_scheduled_posts",
        action: "scheduled_post",
        name: "Scheduled Google Business Posts",
        description: "Publishes scheduled local promotional posts and offers with AI generated imagery & CTA buttons.",
        endpoint: "/api/cron/scheduled-posts",
        schedule: "Every hour",
        enabled: true,
      },
      {
        id: "cron_daily_rankings",
        action: "daily_rankings",
        name: "Daily 5x5 Grid Local Search Rankings",
        description: "Scans real Google Places 5x5 geo-grid (1 km spacing) for all active target keywords.",
        endpoint: "/api/cron/daily-rankings",
        schedule: "Every day at midnight",
        enabled: true,
      },
      {
        id: "cron_weekly_competitors",
        action: "weekly_competitor",
        name: "Weekly Competitor Benchmark & Strategy",
        description: "Discovers top 10 local competitors within 3 km and regenerates Gemini competitive audit.",
        endpoint: "/api/cron/weekly-competitors",
        schedule: "Every Monday at 6:00 AM",
        enabled: true,
      },
      {
        id: "cron_booking_reminders",
        action: "booking_reminder",
        name: "24-Hour WhatsApp Appointment Reminders",
        description: "Sends automated WhatsApp confirmation reminder to patients and clients 24 hours prior to appointment.",
        endpoint: "/api/cron/booking-reminders",
        schedule: "Every 2 hours",
        enabled: true,
      },
      {
        id: "cron_review_requests",
        action: "review_request",
        name: "Post-Booking WhatsApp Review Funnel (2h later)",
        description: "Dispatches 5-star review funnel link to clients exactly 2 hours after booking completion.",
        endpoint: "/api/cron/review-requests",
        schedule: "Every 30 minutes",
        enabled: true,
      },
    ];

    return NextResponse.json({
      success: true,
      logs: logs.map((l) => ({
        id: l.id,
        action: l.action,
        entityType: l.entityType,
        details: l.details,
        status: l.status,
        createdAt: l.createdAt.toISOString(),
      })),
      toggles,
    });
  } catch (err: any) {
    console.error("[Activity Logs GET] Error:", err);
    return NextResponse.json({ logs: [], toggles: [] });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, triggerEndpoint } = body;

    // If manual trigger requested
    if (triggerEndpoint) {
      const appUrl =
        process.env.APP_URL ||
        process.env.NEXTAUTH_URL ||
        "http://localhost:3000";
      const cronSecret = process.env.CRON_SECRET || "cron_secret_secure_ai_local";

      const res = await fetch(`${appUrl}${triggerEndpoint}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cronSecret}`,
          "Content-Type": "application/json",
        },
      });

      const data = await res.json().catch(() => ({}));

      return NextResponse.json({
        success: true,
        message: `Cron job (${triggerEndpoint}) executed successfully!`,
        result: data,
      });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[Activity Logs POST] Error:", err);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
