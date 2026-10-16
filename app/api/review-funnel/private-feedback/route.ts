import { NextRequest, NextResponse } from "next/server";
import { addReviewRequest, updateReviewRequest, getBusinessBySlug } from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, businessId, slug, customerName, phone, rating, feedback, contactPreference } = body;

    let targetBizId = businessId;
    if (!targetBizId && slug) {
      const biz = getBusinessBySlug(slug);
      targetBizId = biz?.id || "default";
    }

    const feedbackText = feedback || body.text || "(No written details provided)";

    if (id) {
      await updateReviewRequest(id, {
        customerName: customerName || undefined,
        phone: phone || undefined,
        rating: rating ? Number(rating) : 1,
        text: `[PRIVATE FEEDBACK]: ${feedbackText}`,
        status: "private_feedback",
      });
    } else {
      await addReviewRequest({
        businessId: targetBizId || "default",
        customerName: customerName || "Anonymous Customer",
        phone: phone || null,
        rating: rating ? Number(rating) : 1,
        text: `[PRIVATE FEEDBACK]: ${feedbackText}`,
        source: body.source || "link",
        status: "private_feedback",
      });
    }

    console.log(`[Review Funnel] Private owner feedback recorded for business ${targetBizId}: ${feedbackText}`);

    return NextResponse.json({
      success: true,
      message: "Your private feedback has been delivered directly to the business owner. Thank you for helping us improve!",
    });
  } catch (error: any) {
    console.error("[Review Funnel Private Feedback] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to submit private feedback" },
      { status: 500 }
    );
  }
}
