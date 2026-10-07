/**
 * GET, PUT, DELETE /api/automations/[id]
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getAutomationById,
  updateAutomation,
  deleteAutomation,
} from "@/lib/services/automation-service";
import { DEMO_BUSINESS } from "@/lib/demo-data";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const automation = await getAutomationById(params.id, DEMO_BUSINESS.id);
    if (!automation) {
      return NextResponse.json(
        { error: "Automation not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, automation });
  } catch (error) {
    console.error("[api/automations/[id] GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch automation." },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const updated = await updateAutomation(params.id, body, DEMO_BUSINESS.id);

    if (!updated) {
      return NextResponse.json(
        { error: "Automation not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, automation: updated });
  } catch (error) {
    console.error("[api/automations/[id] PUT] Error:", error);
    return NextResponse.json(
      { error: "Failed to update automation." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const deleted = await deleteAutomation(params.id, DEMO_BUSINESS.id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Automation not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Automation deleted." });
  } catch (error) {
    console.error("[api/automations/[id] DELETE] Error:", error);
    return NextResponse.json(
      { error: "Failed to delete automation." },
      { status: 500 }
    );
  }
}
