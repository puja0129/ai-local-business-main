import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getFunnelStats,
  getStoredBusiness,
  addReviewRequest,
  getReviewRequestsForBusiness,
} from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const userEmail = session?.user?.email || undefined;

    // Return zero stats if not logged in
    if (!userEmail) {
      return NextResponse.json({
        success: true,
        stats: {
          totalRequests: 0,
          delivered: 0,
          opened: 0,
          reviewsCompleted: 0,
          conversionRate: 0,
          privateFeedbackCount: 0,
          averageRating: 0,
        },
        recentRequests: [],
        business: null,
      });
    }

    const biz = getStoredBusiness(userEmail);

    const stats = await getFunnelStats(biz?.id, userEmail);
    const requests = await getReviewRequestsForBusiness(biz?.id, userEmail);

    return NextResponse.json({
      success: true,
      stats,
      recentRequests: requests.slice(0, 15),
      business: biz
        ? {
            id: biz.id,
            name: biz.name,
            slug: biz.slug || "radha-krishna-marketing",
            googlePlaceId: biz.googlePlaceId || biz.placeId || "ChIJ7894981048102948",
            reviewLink:
              biz.reviewLink ||
              `https://search.google.com/local/writereview?placeid=${biz.googlePlaceId || biz.placeId || "ChIJ7894981048102948"}`,
            quickTags: biz.quickTags || ["Friendly staff", "Fast service", "Clean", "Good price"],
            autoReplyMode: biz.autoReplyMode || "approve",
          }
        : null,
    });
  } catch (error: any) {
    console.error("[Review Funnel Stats] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to load funnel stats" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const biz = getStoredBusiness(userEmail);
    const body = await request.json();
    const { action, customerName, phone, businessId } = body;

    const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "localhost:3000";
    const protocol = host.includes("localhost") ? "http" : "https";
    const origin = `${protocol}://${host}`;

    if (action === "create_request" || action === "send_whatsapp") {
      const targetBizId = businessId || biz?.id || "default";
      const bizName = biz?.name || "Our Business";
      const slug = biz?.slug || "radha-krishna-marketing";

      // Format phone number for wa.me (remove spaces, symbols; ensure country code if India)
      let cleanPhone = (phone || "").replace(/[^\d+]/g, "");
      if (cleanPhone.startsWith("+")) {
        cleanPhone = cleanPhone.substring(1);
      } else if (cleanPhone.length === 10) {
        cleanPhone = `91${cleanPhone}`;
      }

      const newReq = await addReviewRequest(
        {
          businessId: targetBizId,
          customerName: customerName ? customerName.trim() : null,
          phone: cleanPhone || null,
          source: "whatsapp",
          status: "opened",
        },
        userEmail
      );

      const reviewUrl = `${origin}/review/${slug}?src=whatsapp&c=${newReq.id}`;
      const greetingName = customerName ? customerName.trim().split(" ")[0] : "there";
      const messageText = `Hi ${greetingName}! 👋 Thank you for choosing ${bizName}. Could you please take 30 seconds to share your experience with us? It means the world to our team: ${reviewUrl}`;
      const waLink = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`;

      return NextResponse.json({
        success: true,
        requestId: newReq.id,
        reviewUrl,
        waLink,
        message: messageText,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("[Review Funnel Request Action] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create review request" },
      { status: 500 }
    );
  }
}
