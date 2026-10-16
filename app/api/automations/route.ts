/**
 * GET /api/automations - List all Google Business automations
 * POST /api/automations - Create a new automation
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getAutomations,
  createAutomation,
} from "@/lib/services/automation-service";
import { getStoredBusiness } from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    const bizId = business?.id || "default";
    const automations = await getAutomations(bizId);

    return NextResponse.json({
      success: true,
      automations,
      businessName: business?.name || "Google Business Profile",
      isDemo: !session?.accessToken,
    });
  } catch (error) {
    console.error("[api/automations GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to load automations." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);
    if (!business) {
      return NextResponse.json(
        { error: "No active business profile found." },
        { status: 404 }
      );
    }
    const body = await request.json();
    const { name, description, triggerType, conditions, actions, status = "active" } = body;

    if (!name || !triggerType || !actions || !Array.isArray(actions) || actions.length === 0) {
      return NextResponse.json(
        { error: "Missing required fields: name, triggerType, actions" },
        { status: 400 }
      );
    }

    const newAutomation = await createAutomation({
      businessId: business.id,
      name,
      description: description || null,
      triggerType,
      conditions: conditions || {},
      actions,
      status,
      isDemo: !session?.accessToken,
    });

    return NextResponse.json({
      success: true,
      automation: newAutomation,
    });
  } catch (error) {
    console.error("[api/automations POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to create automation." },
      { status: 500 }
    );
  }
}
