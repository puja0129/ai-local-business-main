import {
  getAutomations,
  createAutomation,
  updateAutomation,
  toggleAutomationStatus,
  executeAutomation,
  getAutomationRuns,
  getPendingApprovals,
  approveAndPublishReviewReply,
  getAutomationStats,
} from "../lib/services/automation-service";
import { DEMO_BUSINESS } from "../lib/demo-data";

async function runTests() {
  console.log("=== STARTING AUTOMATION ENGINE TESTS ===");

  // 1. List Automations
  const list = await getAutomations(DEMO_BUSINESS.id);
  console.log(`[PASS] Fetched ${list.length} initial automations.`);
  if (list.length === 0) throw new Error("Expected at least 1 automation");

  // 2. Create Automation
  const created = await createAutomation({
    businessId: DEMO_BUSINESS.id,
    name: "Test VIP Review Reply",
    description: "Automated test rule",
    triggerType: "positive_review",
    conditions: { minRating: 5, onlyUnreplied: true },
    actions: [{ type: "ai_reply_publish", tone: "premium", language: "English" }, { type: "audit_log" }],
    status: "active",
    isDemo: true,
  });
  console.log(`[PASS] Created automation: ${created.name} (${created.id})`);

  // 3. Toggle Status
  const toggled = await toggleAutomationStatus(created.id, "paused", DEMO_BUSINESS.id);
  console.log(`[PASS] Toggled status to: ${toggled?.status}`);
  if (toggled?.status !== "paused") throw new Error("Failed to toggle status");

  await toggleAutomationStatus(created.id, "active", DEMO_BUSINESS.id);

  // 4. Run Now - Review Auto-Reply
  console.log("Executing Review Auto-Reply Automation...");
  const run1 = await executeAutomation(created.id, { runType: "manual" });
  console.log(`[PASS] Run 1 completed with status: ${run1.status}, steps: ${run1.stepLogs.length}, duration: ${run1.durationMs}ms`);
  if (run1.status !== "success") throw new Error("Expected run 1 to succeed");

  // 5. Run Now - Negative Review with Approval Gate
  const negAuto = list.find((a) => a.triggerType === "negative_review") || list[1];
  console.log(`Executing Negative Review Automation (${negAuto.name})...`);
  const run2 = await executeAutomation(negAuto.id, { runType: "manual" });
  console.log(`[PASS] Run 2 completed with status: ${run2.status} (Human Approval Gate verified)`);
  if (run2.status !== "needs_approval") throw new Error("Expected run 2 to require approval");

  // 6. Check Approval Queue & Approve
  const pending = await getPendingApprovals(DEMO_BUSINESS.id);
  console.log(`[PASS] Pending approvals count: ${pending.length}`);
  if (pending.length > 0) {
    const approvalToPublish = pending[0];
    const publishResult = await approveAndPublishReviewReply(
      approvalToPublish.id,
      "Dear Customer, we sincerely apologize and look forward to welcoming you back for a complimentary visit."
    );
    console.log(`[PASS] Approved & published reply: ${publishResult.message}`);
  }

  // 7. Stats
  const stats = await getAutomationStats(DEMO_BUSINESS.id);
  console.log(`[PASS] Aggregate Stats: Total=${stats.totalAutomations}, Active=${stats.activeAutomations}, TotalRuns=${stats.totalRuns}, PendingApprovals=${stats.pendingApprovals}`);

  console.log("=== ALL AUTOMATION TESTS PASSED SUCCESSFULLY ===");
}

runTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
