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
import { DEMO_BUSINESS } from "@/lib/demo-data";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    // Use tenant context or fallback to demo business
    const businessId = DEMO_BUSINESS.id;
    const automations = await getAutomations(businessId);

    return NextResponse.json({
      success: true,
      automations,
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
    const body = await request.json();
    const { name, description, triggerType, conditions, actions, status = "active" } = body;

    if (!name || !triggerType || !actions || !Array.isArray(actions) || actions.length === 0) {
      return NextResponse.json(
        { error: "Missing required fields: name, triggerType, actions" },
        { status: 400 }
      );
    }

    const newAutomation = await createAutomation({
      businessId: DEMO_BUSINESS.id,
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
