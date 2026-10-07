/**
 * POST /api/automations/cron
 * Scheduled runner endpoint.
 * Executes active recurring/scheduled automations.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  getAutomations,
  executeAutomation,
} from "@/lib/services/automation-service";
import { DEMO_BUSINESS } from "@/lib/demo-data";

export async function POST(request: NextRequest) {
  try {
    const automations = await getAutomations(DEMO_BUSINESS.id);
    const activeScheduled = automations.filter(
      (a) =>
        a.status === "active" &&
        ["recurring_post", "scheduled_post", "profile_health"].includes(a.triggerType)
    );

    const results = [];
    for (const auto of activeScheduled) {
      const run = await executeAutomation(auto.id, {
        runType: "scheduled",
      });
      results.push({
        automationId: auto.id,
        name: auto.name,
        status: run.status,
        durationMs: run.durationMs,
      });
    }

    return NextResponse.json({
      success: true,
      executedCount: results.length,
      runs: results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[api/automations/cron] Error:", error);
    return NextResponse.json(
      { error: "Failed to run scheduled automations." },
      { status: 500 }
    );
  }
}
