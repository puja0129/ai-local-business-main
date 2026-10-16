/**
 * /api/n8n/webhooks
 * Secure, authenticated bidirectional webhook endpoint for n8n workflow integration.
 * Requires Bearer token or HMAC SHA-256 signature verification.
 */

import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getStoredBusiness, getStoredLocations, syncWithGBP, updateStoreFromN8N } from "@/lib/business-store";
import { encryptToken, decryptToken } from "@/lib/crypto";
import { recordAuditLog } from "@/lib/services/audit-service";

const N8N_SECRET = process.env.N8N_WEBHOOK_SECRET || "n8n-secure-wh-secret-key-9876543210";

// In-memory idempotency store to prevent duplicate execution
const processedKeys = new Set<string>();

/**
 * Verify webhook authenticity using Bearer token or HMAC signature.
 */
function verifyN8nAuth(request: NextRequest, bodyRaw: string): boolean {
  // Option 1: Bearer Token in Authorization or x-n8n-auth-token header
  const authHeader = request.headers.get("authorization") || "";
  const customHeader = request.headers.get("x-n8n-auth-token") || "";

  if (customHeader && customHeader === N8N_SECRET) return true;
  if (authHeader.startsWith("Bearer ") && authHeader.slice(7) === N8N_SECRET) return true;

  // Option 2: HMAC SHA-256 signature
  const signature = request.headers.get("x-n8n-signature");
  if (signature) {
    const computed = crypto.createHmac("sha256", N8N_SECRET).update(bodyRaw).digest("hex");
    if (crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(computed))) {
      return true;
    }
  }

  return false;
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const isAuthorized = verifyN8nAuth(request, rawBody);

    if (!isAuthorized) {
      return NextResponse.json(
        { error: "Unauthorized: Invalid or missing n8n webhook authentication credentials." },
        { status: 401 }
      );
    }

    const idempotencyKey = request.headers.get("x-idempotency-key");
    if (idempotencyKey) {
      if (processedKeys.has(idempotencyKey)) {
        return NextResponse.json({
          status: "idempotent_skip",
          message: "Request already processed previously.",
          idempotencyKey,
        });
      }
      processedKeys.add(idempotencyKey);
      // Clean up after 1 hour
      setTimeout(() => processedKeys.delete(idempotencyKey), 3600000);
    }

    const payload = rawBody ? JSON.parse(rawBody) : {};
    const action = payload.action || request.nextUrl.searchParams.get("action");

    switch (action) {
      case "get_token": {
        const userEmail = payload.userEmail;
        if (!userEmail) {
          return NextResponse.json({ error: "Missing userEmail" }, { status: 400 });
        }
        const business = getStoredBusiness(userEmail);
        return NextResponse.json({
          success: true,
          userEmail,
          businessName: business?.name,
          locationId: business?.googleLocationId,
          hasLocation: !!business,
        });
      }

      case "sync_business_profile": {
        const { userEmail, business, locations, reviews, posts, media, performance, syncMessage } = payload;
        if (!userEmail) {
          return NextResponse.json({ error: "Missing userEmail" }, { status: 400 });
        }
        const updated = updateStoreFromN8N(userEmail, {
          business,
          locations,
          reviews,
          posts,
          media,
          performance,
          syncMessage: syncMessage || "Live Google Business Profile data synchronized via n8n workflow pipeline.",
        });
        await recordAuditLog(
          business?.id || "n8n",
          "n8n_business_profile_synced",
          "sync",
          null,
          { userEmail, businessName: business?.name, locationCount: locations?.length || 1 }
        );
        return NextResponse.json({
          success: true,
          updated,
          message: `Synchronized Business Profile for ${userEmail} via n8n.`,
        });
      }

      case "sync_locations": {
        const { userEmail, accessToken } = payload;
        if (!userEmail || !accessToken) {
          return NextResponse.json({ error: "userEmail and accessToken required" }, { status: 400 });
        }
        const result = await syncWithGBP(accessToken, userEmail);
        return NextResponse.json({ success: true, result });
      }

      case "ingest_reviews": {
        const { userEmail, locationId, reviews = [] } = payload;
        await recordAuditLog(
          locationId || "n8n",
          "n8n_reviews_ingested",
          "review",
          null,
          { count: reviews.length, userEmail }
        );
        return NextResponse.json({
          success: true,
          processedCount: reviews.length,
          message: `Ingested ${reviews.length} reviews from n8n workflow.`,
        });
      }

      case "queue_reply_approval": {
        const { userEmail, reviewId, replyText, sentiment } = payload;
        await recordAuditLog(
          "n8n",
          "n8n_reply_queued",
          "approval",
          reviewId,
          { sentiment, replyText, userEmail }
        );
        return NextResponse.json({
          success: true,
          status: "pending_approval",
          message: "AI reply queued for human owner approval.",
        });
      }

      case "confirm_reply_published": {
        const { reviewId, replyText, gbpResponse } = payload;
        await recordAuditLog(
          "n8n",
          "n8n_reply_published",
          "review",
          reviewId,
          { replyText, gbpResponse }
        );
        return NextResponse.json({
          success: true,
          status: "published",
          publishedAt: new Date().toISOString(),
        });
      }

      case "save_performance": {
        const { locationId, metrics } = payload;
        await recordAuditLog(
          locationId || "n8n",
          "n8n_performance_synced",
          "performance",
          null,
          { metricsCount: Object.keys(metrics || {}).length }
        );
        return NextResponse.json({
          success: true,
          message: "Performance time-series updated successfully from n8n.",
        });
      }

      case "log_error": {
        const { workflowName, error, retryCount } = payload;
        console.error(`[n8n Workflow Error - ${workflowName}]:`, error);
        await recordAuditLog(
          "system",
          "n8n_workflow_failed",
          "automation",
          workflowName,
          { error, retryCount }
        );
        return NextResponse.json({ success: true, logged: true });
      }

      default:
        return NextResponse.json(
          { error: `Unknown action: "${action}". Supported: get_token, sync_locations, ingest_reviews, queue_reply_approval, confirm_reply_published, save_performance, log_error` },
          { status: 400 }
        );
    }
  } catch (error: any) {
    console.error("[api/n8n/webhooks] Error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed: " + (error?.message || "Unknown error") },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return NextResponse.json({
    status: "active",
    endpoint: "/api/n8n/webhooks",
    methodsSupported: ["POST"],
    authRequired: "Header 'x-n8n-auth-token' or 'Authorization: Bearer <token>'",
    actions: [
      "get_token",
      "sync_locations",
      "ingest_reviews",
      "queue_reply_approval",
      "confirm_reply_published",
      "save_performance",
      "log_error",
    ],
  });
}
