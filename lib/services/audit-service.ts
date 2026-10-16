/**
 * Audit Logging Service
 * Tracks important AI, messaging, and business actions.
 */

import { supabase } from "@/lib/supabase";
import type { AuditLog } from "@/types";

export type AuditAction =
  | "ai_reply_generated"
  | "reply_approved"
  | "reply_published"
  | "post_generated"
  | "media_uploaded"
  | "competitor_analyzed"
  | "website_generated"
  | "whatsapp_message_sent"
  | "booking_created"
  | "booking_confirmed"
  | "catalog_synced"
  | "automation_run"
  | "n8n_reviews_ingested"
  | "n8n_reply_queued"
  | "n8n_reply_published"
  | "n8n_performance_synced"
  | "n8n_workflow_failed"
  | (string & {});

export async function recordAuditLog(
  businessId: string,
  action: AuditAction,
  entityType: string,
  entityId?: string | null,
  metadata?: Record<string, unknown>,
  userId?: string | null
): Promise<AuditLog> {
  const logEntry: AuditLog = {
    id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    businessId,
    userId: userId || null,
    action,
    entityType,
    entityId: entityId || null,
    metadata: metadata || {},
    createdAt: new Date().toISOString(),
  };

  if (supabase) {
    try {
      await supabase.from("audit_logs").insert([
        {
          business_id: businessId,
          user_id: userId,
          action,
          entity_type: entityType,
          entity_id: entityId,
          metadata: metadata || {},
        },
      ]);
    } catch (err) {
      console.warn("[Audit Log] Failed to persist log in Supabase:", err);
    }
  }

  return logEntry;
}
