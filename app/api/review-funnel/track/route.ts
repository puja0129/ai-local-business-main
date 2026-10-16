import { NextRequest, NextResponse } from "next/server";
import { addReviewRequest, updateReviewRequest, getBusinessBySlug } from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, businessId, slug, customerName, phone, rating, text, source = "link", status = "opened" } = body;

    let targetBizId = businessId;
    if (!targetBizId && slug) {
      const biz = getBusinessBySlug(slug);
      targetBizId = biz?.id || "default";
    }

    if (id) {
      const existing = await updateReviewRequest(id, {
        ...(customerName !== undefined && { customerName }),
        ...(phone !== undefined && { phone }),
        ...(rating !== undefined && { rating: Number(rating) }),
        ...(text !== undefined && { text }),
        ...(status !== undefined && { status }),
        ...(source !== undefined && { source }),
      });
      if (existing) {
        return NextResponse.json({ success: true, request: existing });
      }
    }

    // Otherwise create a new ReviewRequest record
    const newRecord = await addReviewRequest({
      id: id || undefined,
      businessId: targetBizId || "default",
      customerName: customerName || null,
      phone: phone || null,
      rating: rating ? Number(rating) : null,
      text: text || null,
      source: source || "link",
      status: status || "opened",
    });

    return NextResponse.json({ success: true, request: newRecord });
  } catch (error: any) {
    console.error("[Review Funnel Track] Error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to track funnel event" },
      { status: 500 }
    );
  }
}
