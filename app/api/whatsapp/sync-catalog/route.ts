/**
 * POST /api/whatsapp/sync-catalog
 * Syncs the business services catalog directly into WhatsApp Business Commerce Store.
 */

import { NextRequest, NextResponse } from "next/server";
import { syncCatalogWithMeta } from "@/lib/whatsapp/catalog";
import { recordAuditLog } from "@/lib/services/audit-service";
import { DEMO_BUSINESS } from "@/lib/demo-data";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { items = [] } = body;

    const result = await syncCatalogWithMeta(items);

    await recordAuditLog(
      DEMO_BUSINESS.id,
      "catalog_synced",
      "catalog",
      result.catalogId,
      { syncedCount: result.syncedCount, isDemo: result.isDemo }
    );

    return NextResponse.json({
      success: true,
      syncedCount: result.syncedCount,
      catalogId: result.catalogId,
      syncedAt: result.syncedAt,
      isDemo: result.isDemo,
      message: result.message,
    });
  } catch (error) {
    console.error("[WhatsApp sync-catalog] Error:", error);
    return NextResponse.json(
      { error: "Failed to sync catalog" },
      { status: 500 }
    );
  }
}
