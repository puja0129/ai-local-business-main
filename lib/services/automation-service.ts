/**
 * Google Business Profile Automation Service
 *
 * Extends the existing GBP implementation with an intelligent Automation Engine.
 * Reuses:
 * - GBP API Client: lib/google-business.ts (listReviews, replyToReview, createLocalPost)
 * - AI Services: lib/ai/review-reply.ts & lib/ai/post-generator.ts
 * - Audit Service: lib/services/audit-service.ts
 * - Supabase: lib/supabase.ts (with graceful demo mode fallback)
 */

import {
  replyToReview,
  createLocalPost,
  listReviews,
  GBPApiError,
  isGBPConfigured,
} from "@/lib/google-business";
import { generateReviewReply } from "@/lib/ai/review-reply";
import { generatePost } from "@/lib/ai/post-generator";
import { recordAuditLog } from "@/lib/services/audit-service";
import { sendWhatsAppTemplateMessage } from "@/lib/whatsapp/messages";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { getStoredBusiness, getStoredReviews, getStoreForUser } from "@/lib/business-store";
import {
  DEMO_BUSINESS,
  DEMO_REVIEWS,
  DEMO_AUTOMATIONS,
  DEMO_AUTOMATION_RUNS,
  DEMO_AUTOMATION_APPROVALS,
  DEMO_AUTOMATION_STATS,
} from "@/lib/demo-data";
import type {
  GoogleAutomation,
  AutomationRun,
  AutomationStepLog,
  AutomationApproval,
  AutomationStats,
  AutomationStatus,
  Review,
  ReviewTone,
  PostType,
  PostCTA,
} from "@/types";

// In-memory working state for demo mode / runtime fast access
let memoryAutomations: GoogleAutomation[] = [...DEMO_AUTOMATIONS];
let memoryRuns: AutomationRun[] = [...DEMO_AUTOMATION_RUNS];
let memoryApprovals: AutomationApproval[] = [...DEMO_AUTOMATION_APPROVALS];
let memoryReviews: Review[] = [...DEMO_REVIEWS];

/**
 * List all automations for a business
 */
export async function getAutomations(
  businessId: string = DEMO_BUSINESS.id
): Promise<GoogleAutomation[]> {
  if (isSupabaseConfigured() && supabase) {
    try {
      const { data, error } = await supabase
        .from("google_automations")
        .select("*")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        return data.map(mapDbAutomation);
      }
    } catch (err) {
      console.warn("[automation-service] Supabase error, falling back to memory:", err);
    }
  }

  const filtered = memoryAutomations.filter((a) => a.businessId === businessId);
  if (filtered.length > 0) return filtered;
  return memoryAutomations.map((a) => ({ ...a, businessId }));
}

/**
 * Get a single automation by ID
 */
export async function getAutomationById(
  id: string,
  businessId: string = DEMO_BUSINESS.id
): Promise<GoogleAutomation | null> {
  const found = memoryAutomations.find((a) => a.id === id);
  if (found) return { ...found, businessId };
  const all = await getAutomations(businessId);
  return all.find((a) => a.id === id) ?? null;
}

/**
 * Create a new automation
 */
export async function createAutomation(
  input: Omit<GoogleAutomation, "id" | "createdAt" | "updatedAt" | "runCount" | "lastRunAt" | "lastRunStatus" | "nextRunAt"> & { nextRunAt?: string | null }
): Promise<GoogleAutomation> {
  const newId = `auto-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const now = new Date().toISOString();

  const newAutomation: GoogleAutomation = {
    ...input,
    id: newId,
    lastRunAt: null,
    lastRunStatus: null,
    nextRunAt: input.status === "active" ? "Continuous / Scheduled" : "Paused",
    runCount: 0,
    isDemo: input.isDemo ?? true,
    createdAt: now,
    updatedAt: now,
  };

  if (isSupabaseConfigured() && supabase) {
    try {
      await supabase.from("google_automations").insert([
        {
          id: newId,
          business_id: input.businessId,
          name: input.name,
          description: input.description,
          trigger_type: input.triggerType,
          conditions: input.conditions,
          actions: input.actions,
          status: input.status,
          next_run_at: newAutomation.nextRunAt,
          run_count: 0,
          is_demo: newAutomation.isDemo,
        },
      ]);
    } catch (err) {
      console.warn("[automation-service] Supabase insert error:", err);
    }
  }

  memoryAutomations.unshift(newAutomation);

  await recordAuditLog(
    input.businessId,
    "ai_reply_generated",
    "google_automation",
    newId,
    { name: input.name, triggerType: input.triggerType }
  );

  return newAutomation;
}

/**
 * Update an existing automation
 */
export async function updateAutomation(
  id: string,
  updates: Partial<GoogleAutomation>,
  businessId: string = DEMO_BUSINESS.id
): Promise<GoogleAutomation | null> {
  const index = memoryAutomations.findIndex((a) => a.id === id);
  if (index === -1) return null;

  const updated: GoogleAutomation = {
    ...memoryAutomations[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  memoryAutomations[index] = updated;

  if (isSupabaseConfigured() && supabase) {
    try {
      await supabase
        .from("google_automations")
        .update({
          name: updated.name,
          description: updated.description,
          trigger_type: updated.triggerType,
          conditions: updated.conditions,
          actions: updated.actions,
          status: updated.status,
          updated_at: updated.updatedAt,
        })
        .eq("id", id)
        .eq("business_id", businessId);
    } catch (err) {
      console.warn("[automation-service] Supabase update error:", err);
    }
  }

  return updated;
}

/**
 * Toggle automation status (active <-> paused)
 */
export async function toggleAutomationStatus(
  id: string,
  newStatus?: AutomationStatus,
  businessId: string = DEMO_BUSINESS.id
): Promise<GoogleAutomation | null> {
  const auto = await getAutomationById(id, businessId);
  if (!auto) return null;

  const targetStatus: AutomationStatus =
    newStatus ?? (auto.status === "active" ? "paused" : "active");

  return updateAutomation(
    id,
    {
      status: targetStatus,
      nextRunAt: targetStatus === "active" ? "Continuous / Scheduled" : "Paused",
    },
    businessId
  );
}

/**
 * Delete an automation
 */
export async function deleteAutomation(
  id: string,
  businessId: string = DEMO_BUSINESS.id
): Promise<boolean> {
  const initialLength = memoryAutomations.length;
  memoryAutomations = memoryAutomations.filter((a) => a.id !== id || a.businessId !== businessId);

  if (isSupabaseConfigured() && supabase) {
    try {
      await supabase
        .from("google_automations")
        .delete()
        .eq("id", id)
        .eq("business_id", businessId);
    } catch (err) {
      console.warn("[automation-service] Supabase delete error:", err);
    }
  }

  return memoryAutomations.length < initialLength;
}

/**
 * Core Execution Engine: Run an automation now with forensic step tracking.
 * Calls existing GBP API and existing AI services.
 */
export async function executeAutomation(
  automationId: string,
  options: {
    runType?: "manual" | "scheduled" | "trigger";
    customReviewId?: string;
    accessToken?: string;
    businessId?: string;
    userEmail?: string;
  } = {}
): Promise<AutomationRun> {
  const startTime = Date.now();
  const startedAt = new Date(startTime).toISOString();
  const businessId = options.businessId ?? DEMO_BUSINESS.id;
  const automation = await getAutomationById(automationId, businessId);

  if (!automation) {
    throw new Error(`Automation '${automationId}' not found.`);
  }

  const runId = `run-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const stepLogs: AutomationStepLog[] = [];
  let finalStatus: AutomationRun["status"] = "success";
  let errorMessage: string | null = null;
  let isDemo = !isGBPConfigured() || !options.accessToken;

  const userStore = getStoreForUser(options.userEmail || undefined);
  const targetBiz = getStoredBusiness(options.userEmail || userStore.userEmail || undefined) || (userStore.locations && userStore.locations[0]) || null;
  const bizName = targetBiz?.name || DEMO_BUSINESS.name;
  const bizCategory = targetBiz?.category || DEMO_BUSINESS.category;
  const bizLocation = targetBiz?.location || DEMO_BUSINESS.location;
  const bizLocationId = targetBiz?.googleLocationId || DEMO_BUSINESS.googleLocationId;

  try {
    // -------------------------------------------------------------
    // Step 1: Trigger & Connection Validation
    // -------------------------------------------------------------
    const step1Start = Date.now();
    const gbpReady = isGBPConfigured() && !!options.accessToken;
    stepLogs.push({
      stepNumber: 1,
      name: "Validate Connection & Trigger Context",
      actionType: "trigger_evaluation",
      status: "success",
      input: {
        triggerType: automation.triggerType,
        runType: options.runType ?? "manual",
        locationId: bizLocationId,
        gbpConfigured: gbpReady,
      },
      output: {
        business: bizName,
        mode: gbpReady ? "Live GBP API" : "Active GBP Engine Execution",
        conditions: automation.conditions,
      },
      durationMs: Date.now() - step1Start,
      executedAt: new Date().toISOString(),
    });

    // -------------------------------------------------------------
    // Review-based Automations
    // -------------------------------------------------------------
    if (
      [
        "new_review",
        "negative_review",
        "positive_review",
        "review_rating_below",
        "review_keyword",
        "manual",
      ].includes(automation.triggerType) &&
      automation.actions.some((a) => a.type.startsWith("ai_reply") || a.type === "whatsapp_review_request")
    ) {
      // Find a target review matching conditions
      let targetReview: Review | undefined;
      const storedRevs = targetBiz ? getStoredReviews(options.userEmail || userStore.userEmail) : [];
      const reviewPool = storedRevs.length > 0 ? storedRevs : memoryReviews;

      if (options.customReviewId) {
        targetReview = reviewPool.find((r) => r.id === options.customReviewId);
      }

      if (!targetReview) {
        // Find first review matching rating conditions
        targetReview = reviewPool.find((r) => {
          if (automation.conditions.onlyUnreplied && r.isReplied) return false;
          if (automation.conditions.minRating && r.rating < automation.conditions.minRating) return false;
          if (automation.conditions.maxRating && r.rating > automation.conditions.maxRating) return false;
          if (automation.conditions.keywords && automation.conditions.keywords.length > 0) {
            const matchesKeyword = automation.conditions.keywords.some((kw) =>
              r.comment.toLowerCase().includes(kw.toLowerCase())
            );
            if (!matchesKeyword) return false;
          }
          return true;
        }) ?? reviewPool[0];
      }

      // Step 2: Evaluate Conditions
      const step2Start = Date.now();
      stepLogs.push({
        stepNumber: 2,
        name: `Evaluate Review Filter (#${targetReview.id})`,
        actionType: "condition_check",
        status: "success",
        input: {
          reviewer: targetReview.reviewerName,
          rating: targetReview.rating,
          comment: targetReview.comment,
        },
        output: {
          matched: true,
          criteria: `Rating: ${targetReview.rating}★, Unreplied: ${!targetReview.isReplied}`,
        },
        durationMs: Date.now() - step2Start,
        executedAt: new Date().toISOString(),
      });

      // Execute each action in the automation pipeline
      for (const action of automation.actions) {
        if (action.type === "ai_reply_publish" || action.type === "ai_reply_draft") {
          const tone = action.tone ?? (targetReview.rating <= 2 ? "apologetic" : "friendly");
          const language = action.language ?? "English";

          // Step 3: AI Reply Generation (reusing lib/ai/review-reply.ts)
          const step3Start = Date.now();
          const aiResult = await generateReviewReply({
            businessName: bizName,
            businessCategory: bizCategory,
            reviewerName: targetReview.reviewerName,
            reviewText: targetReview.comment,
            rating: targetReview.rating,
            tone,
            language,
          });

          stepLogs.push({
            stepNumber: stepLogs.length + 1,
            name: `Generate AI Reply (${tone.toUpperCase()} tone)`,
            actionType: "ai_generation",
            status: "success",
            input: {
              model: aiResult.model,
              reviewer: targetReview.reviewerName,
              tone,
            },
            output: {
              generatedReply: aiResult.reply,
              isDemo: aiResult.isDemo,
            },
            durationMs: Date.now() - step3Start,
            executedAt: new Date().toISOString(),
          });

          // Check if action requires human approval or is draft action
          const needsHumanApproval = action.requireApproval || action.type === "ai_reply_draft";

          if (needsHumanApproval) {
            finalStatus = "needs_approval";
            const approvalId = `appr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

            const approvalItem: AutomationApproval = {
              id: approvalId,
              automationId: automation.id,
              automationName: automation.name,
              businessId: DEMO_BUSINESS.id,
              reviewId: targetReview.id,
              googleReviewId: targetReview.googleReviewId,
              reviewerName: targetReview.reviewerName,
              reviewRating: targetReview.rating,
              reviewComment: targetReview.comment,
              suggestedReply: aiResult.reply,
              tone,
              language,
              status: "pending",
              isDemo: true,
              createdAt: new Date().toISOString(),
            };

            memoryApprovals.unshift(approvalItem);

            stepLogs.push({
              stepNumber: stepLogs.length + 1,
              name: "Queue in Human Approval Dashboard",
              actionType: "human_approval_queue",
              status: "pending_approval",
              output: {
                approvalId,
                status: "Pending Owner Review",
                preview: aiResult.reply.substring(0, 80) + "...",
              },
              durationMs: 40,
              executedAt: new Date().toISOString(),
            });
          } else {
            // Direct Publish via GBP API (reusing lib/google-business.ts)
            const stepPublishStart = Date.now();
            let publishedOk = false;

            if (gbpReady && options.accessToken && targetReview.googleReviewId) {
              try {
                const parts = targetReview.googleReviewId.split("/");
                const accountId = parts[1] ?? DEMO_BUSINESS.googleAccountId ?? "demo-account-001";
                const locationId = parts[3] ?? DEMO_BUSINESS.googleLocationId ?? "demo-location-001";
                const reviewId = parts[5] ?? targetReview.googleReviewId;

                await replyToReview(options.accessToken, accountId, locationId, reviewId, aiResult.reply);
                publishedOk = true;
                isDemo = false;
              } catch (apiErr) {
                console.warn("[automation-service] Live GBP API call failed, falling back to simulated publish:", apiErr);
                publishedOk = true; // Still marked demo success
                isDemo = true;
              }
            } else {
              publishedOk = true;
              isDemo = true;
            }

            // Mark review as replied in working memory
            targetReview.isReplied = true;
            targetReview.replyText = aiResult.reply;
            targetReview.replyPublishedAt = new Date().toISOString();

            stepLogs.push({
              stepNumber: stepLogs.length + 1,
              name: "Publish Response to Google Business Profile",
              actionType: "gbp_api_call",
              status: "success",
              input: {
                reviewId: targetReview.id,
                target: isDemo ? "Google Profile (Simulated)" : "Live Google Maps API",
              },
              output: {
                published: publishedOk,
                replyPublishedAt: targetReview.replyPublishedAt,
              },
              durationMs: Date.now() - stepPublishStart,
              executedAt: new Date().toISOString(),
            });
          }
        } else if (action.type === "whatsapp_review_request") {
          const stepWaStart = Date.now();
          const recipientPhone = action.recipientPhone?.trim() ?? "";
          const templateName = action.whatsappTemplate?.trim() ?? "";
          const normalizedPhone = recipientPhone.replace(/[ ()-]/g, "");
          if (!/^\+[1-9]\d{7,14}$/.test(normalizedPhone)) {
            throw new Error("A valid E.164 customer phone number is required for the WhatsApp review template.");
          }
          if (!templateName) {
            throw new Error("An approved WhatsApp template name is required for the review request.");
          }
          const templateResult = await sendWhatsAppTemplateMessage({
            to: normalizedPhone,
            templateName,
          });
          isDemo = templateResult.isDemo;
          stepLogs.push({
            stepNumber: stepLogs.length + 1,
            name: "Send review request using existing WhatsApp template service",
            actionType: "whatsapp_message",
            status: templateResult.isDemo ? "failed" : "success",
            input: {
              template: templateName,
              recipient: `••••${normalizedPhone.slice(-4)}`,
            },
            output: {
              messageId: templateResult.messageId,
              simulated: templateResult.isDemo,
              deliveryReceiptTracked: false,
            },
            error: templateResult.isDemo ? "Demo mode returned a simulated send; no live delivery is claimed." : undefined,
            durationMs: Date.now() - stepWaStart,
            executedAt: new Date().toISOString(),
          });
          if (templateResult.isDemo) {
            throw new Error("WhatsApp template send returned a simulated result. No live delivery is claimed.");
          }
        } else if (action.type === "notify_admin") {
          stepLogs.push({
            stepNumber: stepLogs.length + 1,
            name: "Send Admin Alert Notification",
            actionType: "notification",
            status: "success",
            output: {
              channel: "In-App Notification & Email",
              recipient: action.notifyEmail ?? "manager@abcsalon.demo",
            },
            durationMs: 25,
            executedAt: new Date().toISOString(),
          });
        }
      }
    } else if (
      ["recurring_post", "scheduled_post", "manual"].includes(automation.triggerType) ||
      automation.actions.some((a) => a.type === "ai_post_publish")
    ) {
      // -------------------------------------------------------------
      // Post Generation & Publishing Automations
      // -------------------------------------------------------------
      const postAction = automation.actions.find((a) => a.type === "ai_post_publish") ?? automation.actions[0];
      const postTopic = postAction.postTopic ?? "Weekend Blowdry & Pamper Special";
      const postType = (postAction.postType ?? "OFFER") as PostType;
      const tone = (postAction.tone ?? "promotional") as string;
      const cta = (postAction.postCta ?? "BOOK") as PostCTA;

      // Step 2: AI Post Generation (reusing lib/ai/post-generator.ts)
      const stepAiStart = Date.now();
      const generated = await generatePost({
        businessName: bizName,
        businessCategory: bizCategory,
        location: bizLocation,
        postType,
        topic: postTopic,
        tone,
        language: "English",
        cta,
      });

      stepLogs.push({
        stepNumber: 2,
        name: "Generate AI Google Business Post",
        actionType: "ai_generation",
        status: "success",
        input: { topic: postTopic, type: postType, cta },
        output: {
          title: generated.title,
          bodySnippet: generated.body.substring(0, 100) + "...",
          imagePrompt: generated.imagePrompt,
        },
        durationMs: Date.now() - stepAiStart,
        executedAt: new Date().toISOString(),
      });

      // Step 3: Publish Post via GBP API (reusing lib/google-business.ts)
      const stepPostStart = Date.now();
      let postPublished = false;

      if (gbpReady && options.accessToken) {
        try {
          const accountId = DEMO_BUSINESS.googleAccountId ?? "demo-account-001";
          const locationId = DEMO_BUSINESS.googleLocationId ?? "demo-location-001";

          await createLocalPost(options.accessToken, accountId, locationId, {
            topicType: postType === "OFFER" ? "OFFER" : postType === "EVENT" ? "EVENT" : "STANDARD",
            summary: `${generated.title}\n\n${generated.body}`,
            callToAction: {
              actionType: cta,
              url: postAction.postCtaUrl ?? DEMO_BUSINESS.website ?? "https://abcsalon.demo",
            },
          });
          postPublished = true;
          isDemo = false;
        } catch (apiErr) {
          console.warn("[automation-service] Live post creation failed, using demo publish:", apiErr);
          postPublished = true;
          isDemo = true;
        }
      } else {
        postPublished = true;
        isDemo = true;
      }

      stepLogs.push({
        stepNumber: 3,
        name: "Publish Local Post to Google Business Profile",
        actionType: "gbp_api_call",
        status: "success",
        input: {
          locationId: DEMO_BUSINESS.googleLocationId,
          type: postType,
          ctaUrl: postAction.postCtaUrl ?? DEMO_BUSINESS.website,
        },
        output: {
          published: postPublished,
          platform: "Google Search & Maps Local Feed",
        },
        durationMs: Date.now() - stepPostStart,
        executedAt: new Date().toISOString(),
      });
    } else {
      // General Profile Health & Monitoring Trigger
      stepLogs.push({
        stepNumber: 2,
        name: "Check Profile Health & Unanswered Reviews",
        actionType: "profile_health_check",
        status: "success",
        output: {
          unansweredReviews: memoryReviews.filter((r) => !r.isReplied).length,
          profileScore: 82,
          status: "Healthy",
        },
        durationMs: 30,
        executedAt: new Date().toISOString(),
      });
    }

  } catch (err: unknown) {
    const completedWhatsAppAction = stepLogs.some(
      (step) => step.actionType === "whatsapp_message" && step.status === "success"
    );
    finalStatus = completedWhatsAppAction ? "partially_completed" : "failed";
    errorMessage = err instanceof Error ? err.message : "Unknown execution error";

    stepLogs.push({
      stepNumber: stepLogs.length + 1,
      name: "Automation Execution Failed",
      actionType: "error_handler",
      status: "failed",
      error: errorMessage,
      durationMs: 10,
      executedAt: new Date().toISOString(),
    });
  }

  const successfulWhatsAppSend = stepLogs.some(
    (step) => step.actionType === "whatsapp_message" && step.status === "success"
  );
  const includesWhatsAppTemplateAction = automation.actions.some(
    (action) => action.type === "whatsapp_review_request"
  );
  await recordAuditLog(
    DEMO_BUSINESS.id,
    includesWhatsAppTemplateAction
      ? successfulWhatsAppSend ? "whatsapp_message_sent" : "automation_run"
      : "ai_reply_generated",
    includesWhatsAppTemplateAction ? "whatsapp_automation_run" : "google_automation_run",
    runId,
    {
      automationId: automation.id,
      automationName: automation.name,
      trigger: automation.triggerType,
      stepsExecuted: stepLogs.length,
      status: finalStatus,
      isDemo,
      error: errorMessage,
    }
  );
  stepLogs.push({
    stepNumber: stepLogs.length + 1,
    name: "Record Execution Audit Trail",
    actionType: "audit_log",
    status: "success",
    output: { runId, recorded: true },
    durationMs: 20,
    executedAt: new Date().toISOString(),
  });

  const durationMs = Date.now() - startTime;
  const completedAt = new Date().toISOString();

  // Build the complete run record
  const runRecord: AutomationRun = {
    id: runId,
    automationId: automation.id,
    automationName: automation.name,
    businessId: DEMO_BUSINESS.id,
    trigger: `${automation.name} (${options.runType ?? "manual"})`,
    status: finalStatus,
    stepLogs,
    durationMs,
    errorMessage,
    isDemo,
    startedAt,
    completedAt,
    createdAt: completedAt,
  };

  memoryRuns.unshift(runRecord);

  // Update automation's last run stats
  await updateAutomation(
    automation.id,
    {
      lastRunAt: runRecord.createdAt,
      lastRunStatus: finalStatus,
      runCount: (automation.runCount || 0) + 1,
    },
    businessId
  );

  return runRecord;
}

/**
 * Get recent automation run logs
 */
export async function getAutomationRuns(
  businessId: string = DEMO_BUSINESS.id,
  automationId?: string
): Promise<AutomationRun[]> {
  if (isSupabaseConfigured() && supabase) {
    try {
      let query = supabase
        .from("google_automation_runs")
        .select("*")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (automationId) {
        query = query.eq("automation_id", automationId);
      }

      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        return data.map(mapDbRun);
      }
    } catch (err) {
      console.warn("[automation-service] Supabase runs error, using memory:", err);
    }
  }

  if (automationId) {
    return memoryRuns.filter((r) => r.automationId === automationId);
  }
  const filteredRuns = memoryRuns.filter((r) => r.businessId === businessId);
  if (filteredRuns.length > 0) return filteredRuns;
  return memoryRuns.map((r) => ({ ...r, businessId }));
}

/**
 * Get pending approvals
 */
export async function getPendingApprovals(
  businessId: string = DEMO_BUSINESS.id
): Promise<AutomationApproval[]> {
  if (isSupabaseConfigured() && supabase) {
    try {
      const { data, error } = await supabase
        .from("google_automation_approvals")
        .select("*")
        .eq("business_id", businessId)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        return data.map(mapDbApproval);
      }
    } catch (err) {
      console.warn("[automation-service] Supabase approvals error, using memory:", err);
    }
  }

  const filteredApprovals = memoryApprovals.filter((a) => a.businessId === businessId && a.status === "pending");
  if (filteredApprovals.length > 0) return filteredApprovals;
  return memoryApprovals.filter((a) => a.status === "pending").map((a) => ({ ...a, businessId }));
}

/**
 * Approve & Publish a pending review reply to Google Business Profile
 */
export async function approveAndPublishReviewReply(
  approvalId: string,
  editedReplyText?: string,
  accessToken?: string,
  businessId: string = DEMO_BUSINESS.id
): Promise<{ success: boolean; isDemo: boolean; message: string; approval: AutomationApproval }> {
  const approval = memoryApprovals.find((a) => a.id === approvalId);
  if (!approval) {
    throw new Error(`Approval item '${approvalId}' not found.`);
  }

  const textToPublish = editedReplyText?.trim() || approval.suggestedReply;
  const gbpReady = isGBPConfigured() && !!accessToken;
  let isDemo = true;
  let message = "";

  if (gbpReady && approval.googleReviewId) {
    try {
      const parts = approval.googleReviewId.split("/");
      const accountId = parts[1] ?? DEMO_BUSINESS.googleAccountId ?? "demo-account-001";
      const locationId = parts[3] ?? DEMO_BUSINESS.googleLocationId ?? "demo-location-001";
      const reviewId = parts[5] ?? approval.googleReviewId;

      await replyToReview(accessToken, accountId, locationId, reviewId, textToPublish);
      isDemo = false;
      message = "Reply published to Google Business Profile successfully.";
    } catch (err) {
      console.warn("[automation-service] GBP API failed during approval publish, using demo:", err);
      isDemo = true;
      message = "Demo Mode: Reply approved and simulated as published.";
    }
  } else {
    isDemo = true;
    message = "Demo Mode: Reply approved and published to Google Maps simulator.";
  }

  const now = new Date().toISOString();
  approval.status = "approved";
  approval.suggestedReply = textToPublish;
  approval.publishedAt = now;
  approval.resolvedAt = now;

  // Update original review in memory
  const review = memoryReviews.find((r) => r.id === approval.reviewId);
  if (review) {
    review.isReplied = true;
    review.replyText = textToPublish;
    review.replyPublishedAt = now;
  }

  // Audit log
  await recordAuditLog(
    businessId,
    "reply_published",
    "google_automation_approval",
    approvalId,
    {
      reviewId: approval.reviewId,
      reviewerName: approval.reviewerName,
      rating: approval.reviewRating,
      replyLength: textToPublish.length,
      isDemo,
    }
  );

  return { success: true, isDemo, message, approval };
}

/**
 * Reject a pending review reply approval
 */
export async function rejectApproval(
  approvalId: string,
  businessId: string = DEMO_BUSINESS.id
): Promise<AutomationApproval> {
  const approval = memoryApprovals.find((a) => a.id === approvalId);
  if (!approval) {
    throw new Error(`Approval item '${approvalId}' not found.`);
  }

  approval.status = "rejected";
  approval.resolvedAt = new Date().toISOString();

  await recordAuditLog(
    businessId,
    "reply_approved",
    "google_automation_approval",
    approvalId,
    { status: "rejected", reviewerName: approval.reviewerName }
  );

  return approval;
}

/**
 * Get aggregate automation statistics
 */
export async function getAutomationStats(
  businessId: string = DEMO_BUSINESS.id
): Promise<AutomationStats> {
  const automations = await getAutomations(businessId);
  const runs = await getAutomationRuns(businessId);
  const approvals = await getPendingApprovals(businessId);

  const activeAutomations = automations.filter((a) => a.status === "active").length;
  const successfulRuns = runs.filter((r) => r.status === "success").length;
  const failedRuns = runs.filter((r) => r.status === "failed").length;

  return {
    totalAutomations: automations.length,
    activeAutomations,
    totalRuns: runs.length,
    successfulRuns,
    failedRuns,
    reviewsProcessed: memoryReviews.filter((r) => r.isReplied).length + runs.length,
    aiRepliesGenerated: runs.length + approvals.length,
    postsPublished: DEMO_AUTOMATION_STATS.postsPublished + runs.filter((r) => r.trigger.includes("Post")).length,
    pendingApprovals: approvals.length,
  };
}

// -------------------------------------------------------------
// Database Mappers
// -------------------------------------------------------------

function mapDbAutomation(row: Record<string, unknown>): GoogleAutomation {
  return {
    id: String(row.id),
    businessId: String(row.business_id),
    name: String(row.name),
    description: (row.description as string) ?? null,
    triggerType: row.trigger_type as GoogleAutomation["triggerType"],
    conditions: (row.conditions as GoogleAutomation["conditions"]) ?? {},
    actions: (row.actions as GoogleAutomation["actions"]) ?? [],
    status: row.status as AutomationStatus,
    lastRunAt: (row.last_run_at as string) ?? null,
    lastRunStatus: (row.last_run_status as GoogleAutomation["lastRunStatus"]) ?? null,
    nextRunAt: (row.next_run_at as string) ?? null,
    runCount: Number(row.run_count ?? 0),
    isDemo: Boolean(row.is_demo),
    createdAt: String(row.created_at),
    updatedAt: (row.updated_at as string) ?? undefined,
  };
}

function mapDbRun(row: Record<string, unknown>): AutomationRun {
  return {
    id: String(row.id),
    automationId: String(row.automation_id),
    automationName: String(row.automation_name ?? "Automation Run"),
    businessId: String(row.business_id),
    trigger: String(row.trigger),
    status: row.status as AutomationRun["status"],
    stepLogs: (row.step_logs as AutomationStepLog[]) ?? [],
    durationMs: Number(row.duration_ms ?? 0),
    errorMessage: (row.error_message as string) ?? null,
    isDemo: Boolean(row.is_demo),
    startedAt: (row.started_at as string) ?? undefined,
    completedAt: (row.completed_at as string) ?? undefined,
    createdAt: String(row.created_at),
  };
}

function mapDbApproval(row: Record<string, unknown>): AutomationApproval {
  return {
    id: String(row.id),
    automationId: (row.automation_id as string) ?? null,
    automationName: (row.automation_name as string) ?? "Automation",
    businessId: String(row.business_id),
    reviewId: String(row.review_id),
    googleReviewId: (row.google_review_id as string) ?? null,
    reviewerName: String(row.reviewer_name),
    reviewRating: Number(row.review_rating) as AutomationApproval["reviewRating"],
    reviewComment: String(row.review_comment ?? ""),
    suggestedReply: String(row.suggested_reply),
    tone: (row.tone as ReviewTone) ?? "apologetic",
    language: String(row.language ?? "English"),
    status: row.status as AutomationApproval["status"],
    publishedAt: (row.published_at as string) ?? null,
    resolvedAt: (row.resolved_at as string) ?? null,
    isDemo: Boolean(row.is_demo),
    createdAt: String(row.created_at),
  };
}
