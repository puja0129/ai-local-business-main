"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Sparkles,
  Zap,
  Star,
  MessageSquare,
  Send,
  CheckCircle2,
  Phone,
  ArrowRight,
  RefreshCw,
  Clock,
  CheckCheck,
  Calendar,
  Share2,
  Play,
  Plus,
  Trash2,
  Edit,
  Power,
  ShieldAlert,
  AlertTriangle,
  History,
  Check,
  ChevronDown,
  ChevronUp,
  Filter,
  Eye,
  Building2,
  FileText,
  HelpCircle,
  X,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { WhatsAppAutomationPanel } from "./whatsapp-automation-panel";
import type {
  GoogleAutomation,
  AutomationRun,
  AutomationApproval,
  AutomationStats,
  AutomationTriggerType,
  AutomationActionType,
  ReviewTone,
  PostType,
  PostCTA,
} from "@/types";
import {
  DEMO_AUTOMATIONS,
  DEMO_AUTOMATION_RUNS,
  DEMO_AUTOMATION_APPROVALS,
  DEMO_AUTOMATION_STATS,
  DEMO_BUSINESS,
} from "@/lib/demo-data";

export function AutomationsClient() {
  // Main Tab
  const [activeMainTab, setActiveMainTab] = useState<"automations" | "approvals" | "logs" | "booster" | "whatsapp">("automations");

  // State
  const [automations, setAutomations] = useState<GoogleAutomation[]>(DEMO_AUTOMATIONS);
  const [runs, setRuns] = useState<AutomationRun[]>(DEMO_AUTOMATION_RUNS);
  const [approvals, setApprovals] = useState<AutomationApproval[]>(DEMO_AUTOMATION_APPROVALS);
  const [stats, setStats] = useState<AutomationStats>(DEMO_AUTOMATION_STATS);
  const [isLoading, setIsLoading] = useState(false);

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Running State
  const [runningId, setRunningId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  // Run Log Detail Modal
  const [selectedRun, setSelectedRun] = useState<AutomationRun | null>(null);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(runs[0]?.id || null);

  // Automation Builder / Edit Modal
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingAutomation, setEditingAutomation] = useState<GoogleAutomation | null>(null);

  // Form State for Builder
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formTriggerType, setFormTriggerType] = useState<AutomationTriggerType>("positive_review");
  const [formMinRating, setFormMinRating] = useState<number>(5);
  const [formMaxRating, setFormMaxRating] = useState<number>(5);
  const [formKeywords, setFormKeywords] = useState("");
  const [formOnlyUnreplied, setFormOnlyUnreplied] = useState(true);
  const [formActionType, setFormActionType] = useState<AutomationActionType>("ai_reply_publish");
  const [formTone, setFormTone] = useState<ReviewTone>("friendly");
  const [formLanguage, setFormLanguage] = useState("English");
  const [formRequireApproval, setFormRequireApproval] = useState(false);
  const [formWhatsAppTemplate, setFormWhatsAppTemplate] = useState("");
  const [formWhatsAppPhone, setFormWhatsAppPhone] = useState("");
  const [formPostTopic, setFormPostTopic] = useState("Weekend Special & Hair Treatment");
  const [formPostType, setFormPostType] = useState<PostType>("OFFER");
  const [formPostCta, setFormPostCta] = useState<PostCTA>("BOOK");

  // Approval Editing State
  const [editingReplyText, setEditingReplyText] = useState<{ [id: string]: string }>({});
  const [publishingApprovalId, setPublishingApprovalId] = useState<string | null>(null);

  // Review Booster State (Preserved from existing UI)
  const [testPhone, setTestPhone] = useState("+44 7700 900456");
  const [testName, setTestName] = useState("Priya Sharma");
  const [isSendingBooster, setIsSendingBooster] = useState(false);
  const [boosterSuccess, setBoosterSuccess] = useState(false);
  const [autoPostEnabled, setAutoPostEnabled] = useState(true);

  // Load initial data from API
  useEffect(() => {
    async function loadData() {
      try {
        const [autoRes, runsRes, appRes, statsRes] = await Promise.allSettled([
          fetch("/api/automations").then((r) => r.json()),
          fetch("/api/automations/runs").then((r) => r.json()),
          fetch("/api/automations/approvals").then((r) => r.json()),
          fetch("/api/automations/stats").then((r) => r.json()),
        ]);

        if (autoRes.status === "fulfilled" && autoRes.value?.automations) {
          setAutomations(autoRes.value.automations);
        }
        if (runsRes.status === "fulfilled" && runsRes.value?.runs) {
          setRuns(runsRes.value.runs);
        }
        if (appRes.status === "fulfilled" && appRes.value?.approvals) {
          setApprovals(appRes.value.approvals);
        }
        if (statsRes.status === "fulfilled" && statsRes.value?.stats) {
          setStats(statsRes.value.stats);
        }
      } catch (err) {
        console.warn("Using demo data fallback:", err);
      }
    }
    loadData();
  }, []);

  const showToast = (type: "success" | "error" | "info", text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 5000);
  };

  // Run Automation Now
  const handleRunNow = async (automation: GoogleAutomation) => {
    setRunningId(automation.id);
    showToast("info", `Executing '${automation.name}' through Google Business Profile engine...`);

    try {
      const res = await fetch(`/api/automations/${automation.id}/run-now`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();

      if (data.success && data.run) {
        setRuns((prev) => [data.run, ...prev]);
        setSelectedRun(data.run);
        setExpandedLogId(data.run.id);

        // Update local automation last run status
        setAutomations((prev) =>
          prev.map((a) =>
            a.id === automation.id
              ? {
                  ...a,
                  lastRunAt: data.run.createdAt,
                  lastRunStatus: data.run.status,
                  runCount: (a.runCount || 0) + 1,
                }
              : a
          )
        );

        // Refresh approvals if needs approval
        if (data.run.status === "needs_approval") {
          const appRes = await fetch("/api/automations/approvals").then((r) => r.json());
          if (appRes.approvals) setApprovals(appRes.approvals);
          showToast(
            "info",
            `Automation completed! A critical review draft is waiting in your Approval Queue.`
          );
        } else {
          showToast(
            "success",
            `'${automation.name}' ran successfully! ${data.run.stepLogs.length} steps executed.`
          );
        }
      } else {
        showToast("error", data.error || "Failed to execute automation.");
      }
    } catch (err) {
      showToast("error", "Error executing automation.");
    } finally {
      setRunningId(null);
    }
  };

  // Toggle Status
  const handleToggleStatus = async (automation: GoogleAutomation) => {
    const nextStatus = automation.status === "active" ? "paused" : "active";
    try {
      const res = await fetch(`/api/automations/${automation.id}/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (data.success && data.automation) {
        setAutomations((prev) =>
          prev.map((a) => (a.id === automation.id ? data.automation : a))
        );
        showToast("success", `Automation ${nextStatus === "active" ? "activated" : "paused"}.`);
      }
    } catch {
      showToast("error", "Failed to update status.");
    }
  };

  // Delete Automation
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this automation?")) return;
    try {
      const res = await fetch(`/api/automations/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setAutomations((prev) => prev.filter((a) => a.id !== id));
        showToast("success", "Automation deleted.");
      }
    } catch {
      showToast("error", "Failed to delete automation.");
    }
  };

  // Open Create Modal
  const openCreateModal = () => {
    setEditingAutomation(null);
    setFormName("");
    setFormDescription("");
    setFormTriggerType("positive_review");
    setFormMinRating(5);
    setFormMaxRating(5);
    setFormKeywords("");
    setFormOnlyUnreplied(true);
    setFormActionType("ai_reply_publish");
    setFormTone("friendly");
    setFormLanguage("English");
    setFormRequireApproval(false);
    setFormWhatsAppTemplate("");
    setFormWhatsAppPhone("");
    setFormPostTopic("Weekend Special & Hair Treatment");
    setFormPostType("OFFER");
    setFormPostCta("BOOK");
    setIsBuilderOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (automation: GoogleAutomation) => {
    setEditingAutomation(automation);
    setFormName(automation.name);
    setFormDescription(automation.description || "");
    setFormTriggerType(automation.triggerType);
    setFormMinRating(automation.conditions.minRating ?? 1);
    setFormMaxRating(automation.conditions.maxRating ?? 5);
    setFormKeywords(automation.conditions.keywords?.join(", ") || "");
    setFormOnlyUnreplied(automation.conditions.onlyUnreplied ?? true);

    const firstAction = automation.actions[0] || {};
    setFormActionType(firstAction.type || "ai_reply_publish");
    setFormTone(firstAction.tone || "friendly");
    setFormLanguage(firstAction.language || "English");
    setFormRequireApproval(firstAction.requireApproval || firstAction.type === "ai_reply_draft");
    setFormPostTopic(firstAction.postTopic || "Weekend Special & Pamper Treatment");
    setFormPostType(firstAction.postType || "OFFER");
    setFormPostCta(firstAction.postCta || "BOOK");
    setFormWhatsAppTemplate(firstAction.whatsappTemplate || "");
    setFormWhatsAppPhone(firstAction.recipientPhone || "");
    setIsBuilderOpen(true);
  };

  // Save Builder (Create or Update)
  const handleSaveAutomation = async () => {
    if (!formName.trim()) {
      showToast("error", "Please provide an automation name.");
      return;
    }

    const conditions: GoogleAutomation["conditions"] = {
      onlyUnreplied: formOnlyUnreplied,
    };
    if (["positive_review", "review_rating_below"].includes(formTriggerType)) {
      conditions.minRating = Number(formMinRating);
    }
    if (["negative_review", "review_rating_below"].includes(formTriggerType)) {
      conditions.maxRating = Number(formMaxRating);
    }
    if (formKeywords.trim()) {
      conditions.keywords = formKeywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);
    }

    const actions: GoogleAutomation["actions"] = [
      {
        type: formActionType,
        tone: formTone,
        language: formLanguage,
        requireApproval: formRequireApproval,
        postTopic: formPostTopic,
        postType: formPostType,
        postCta: formPostCta,
        postCtaUrl: "https://abcsalon.demo/book",
        whatsappTemplate: formWhatsAppTemplate,
        recipientPhone: formWhatsAppPhone,
      },
      {
        type: "audit_log",
      },
    ];

    try {
      if (editingAutomation) {
        const res = await fetch(`/api/automations/${editingAutomation.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formName,
            description: formDescription,
            triggerType: formTriggerType,
            conditions,
            actions,
          }),
        });
        const data = await res.json();
        if (data.success && data.automation) {
          setAutomations((prev) =>
            prev.map((a) => (a.id === editingAutomation.id ? data.automation : a))
          );
          showToast("success", "Automation updated successfully.");
        }
      } else {
        const res = await fetch("/api/automations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formName,
            description: formDescription,
            triggerType: formTriggerType,
            conditions,
            actions,
            status: "active",
          }),
        });
        const data = await res.json();
        if (data.success && data.automation) {
          setAutomations((prev) => [data.automation, ...prev]);
          showToast("success", "New automation created and activated!");
        }
      }
      setIsBuilderOpen(false);
    } catch {
      showToast("error", "Failed to save automation.");
    }
  };

  // Approve & Publish Review Reply
  const handleApprovePublish = async (approval: AutomationApproval) => {
    setPublishingApprovalId(approval.id);
    const replyText = editingReplyText[approval.id] || approval.suggestedReply;

    try {
      const res = await fetch(`/api/automations/approvals/${approval.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ replyText }),
      });
      const data = await res.json();

      if (data.success) {
        setApprovals((prev) => prev.filter((a) => a.id !== approval.id));
        showToast("success", "Response approved and published to Google Business Profile!");
      } else {
        showToast("error", data.error || "Failed to publish response.");
      }
    } catch {
      showToast("error", "Error publishing response.");
    } finally {
      setPublishingApprovalId(null);
    }
  };

  // Reject Approval Draft
  const handleRejectApproval = async (approvalId: string) => {
    try {
      const res = await fetch(`/api/automations/approvals/${approvalId}/reject`, {
        method: "POST",
      });
      const data = await res.json();
      if (data.success) {
        setApprovals((prev) => prev.filter((a) => a.id !== approvalId));
        showToast("info", "Response draft rejected.");
      }
    } catch {
      showToast("error", "Failed to reject draft.");
    }
  };

  // Send Test Booster (WhatsApp Simulator)
  const handleSendTestBooster = async () => {
    if (!testPhone.trim() || !testName.trim()) return;
    setIsSendingBooster(true);
    await new Promise((r) => setTimeout(r, 1200));
    setIsSendingBooster(false);
    setBoosterSuccess(true);
    setTimeout(() => setBoosterSuccess(false), 6000);
  };

  // Filtered Automations List
  const filteredAutomations = automations.filter((a) => {
    if (statusFilter !== "all" && a.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        a.name.toLowerCase().includes(q) ||
        (a.description && a.description.toLowerCase().includes(q)) ||
        a.triggerType.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getTriggerLabel = (type: AutomationTriggerType) => {
    switch (type) {
      case "positive_review":
        return "5-Star Review Received";
      case "negative_review":
        return "Negative Review (<= 2 Stars)";
      case "new_review":
        return "Any New Google Review";
      case "review_rating_below":
        return "Rating Below Threshold";
      case "review_keyword":
        return "Keyword Mentioned in Review";
      case "recurring_post":
        return "Recurring Scheduled Post";
      case "scheduled_post":
        return "Scheduled Post";
      case "profile_health":
        return "Profile Health & Unanswered Guard";
      case "manual":
      default:
        return "Manual Run Trigger";
    }
  };

  return (
    <div className="p-3.5 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6 animate-fade-in text-foreground">
      {/* Toast Alert Notice */}
      {toastMessage && (
        <div
          className={cn(
            "fixed top-5 right-5 z-50 p-4 rounded-xl shadow-lg border flex items-center gap-3 animate-slide-in max-w-md",
            toastMessage.type === "success" && "bg-emerald-950/90 border-emerald-500/50 text-emerald-100",
            toastMessage.type === "error" && "bg-rose-950/90 border-rose-500/50 text-rose-100",
            toastMessage.type === "info" && "bg-blue-950/90 border-blue-500/50 text-blue-100"
          )}
        >
          {toastMessage.type === "success" && <CheckCircle2 className="h-5 w-5 text-emerald-400 flex-shrink-0" />}
          {toastMessage.type === "error" && <AlertTriangle className="h-5 w-5 text-rose-400 flex-shrink-0" />}
          {toastMessage.type === "info" && <Zap className="h-5 w-5 text-blue-400 flex-shrink-0" />}
          <p className="text-xs font-medium leading-relaxed">{toastMessage.text}</p>
          <button onClick={() => setToastMessage(null)} className="ml-auto text-muted-foreground hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 via-primary to-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0">
              ⚡
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Google + WhatsApp Automations</h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Manage Google Business workflows and manual WhatsApp automations using the existing messaging services.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            onClick={openCreateModal}
            className="text-xs h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-2xs w-full sm:w-auto"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Create Automation
          </Button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* STATS OVERVIEW CARDS */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
        <Card className="border border-border/70 shadow-2xs">
          <CardContent className="p-4 space-y-1">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Total Rules</p>
            <div className="flex items-baseline justify-between">
              <p className="text-2xl font-extrabold">{automations.length}</p>
              <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-500/30">
                {automations.filter((a) => a.status === "active").length} Active
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/70 shadow-2xs">
          <CardContent className="p-4 space-y-1">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Total Executions</p>
            <div className="flex items-baseline justify-between">
              <p className="text-2xl font-extrabold">{runs.length}</p>
              <span className="text-[10px] font-medium text-emerald-600">
                {runs.length > 0 ? Math.round((runs.filter((r) => r.status === "success").length / runs.length) * 100) : 100}% Success
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/70 shadow-2xs">
          <CardContent className="p-4 space-y-1">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Reviews Handled</p>
            <div className="flex items-baseline justify-between">
              <p className="text-2xl font-extrabold">{stats.reviewsProcessed}</p>
              <Badge variant="secondary" className="text-[10px]">AI Auto-Reply</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/70 shadow-2xs">
          <CardContent className="p-4 space-y-1">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Posts Published</p>
            <div className="flex items-baseline justify-between">
              <p className="text-2xl font-extrabold">{stats.postsPublished}</p>
              <span className="text-[10px] text-blue-600 dark:text-blue-400">Google Feed</span>
            </div>
          </CardContent>
        </Card>

        <Card
          onClick={() => setActiveMainTab("approvals")}
          className={cn(
            "border shadow-2xs cursor-pointer transition-all hover:border-amber-500/60",
            approvals.length > 0
              ? "border-amber-500/50 bg-amber-500/5 dark:bg-amber-950/20"
              : "border-border/70"
          )}
        >
          <CardContent className="p-4 space-y-1">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">Approval Queue</p>
              {approvals.length > 0 && <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />}
            </div>
            <div className="flex items-baseline justify-between">
              <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">{approvals.length}</p>
              <Badge variant={approvals.length > 0 ? "warning" : "outline"} className="text-[10px]">
                {approvals.length > 0 ? "Review Needed" : "All Clear"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ========================================================================= */}
      {/* TABS NAVIGATION */}
      {/* ========================================================================= */}
      <Tabs
        value={activeMainTab}
        onValueChange={(v) => setActiveMainTab(v as any)}
        className="space-y-4"
      >
        <div className="flex items-center justify-between border-b border-border pb-2 flex-wrap gap-2">
          <TabsList className="bg-muted/60 p-1">
            <TabsTrigger value="automations" className="text-xs gap-1.5">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              Automations ({automations.length})
            </TabsTrigger>
            <TabsTrigger value="approvals" className="text-xs gap-1.5 relative">
              <ShieldAlert className="h-3.5 w-3.5 text-rose-500" />
              Approval Queue
              {approvals.length > 0 && (
                <span className="ml-1 px-1.5 py-0.2 bg-amber-500 text-white rounded-full text-[9px] font-bold">
                  {approvals.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="logs" className="text-xs gap-1.5">
              <History className="h-3.5 w-3.5 text-blue-500" />
              Execution Logs ({runs.length})
            </TabsTrigger>
            <TabsTrigger value="booster" className="text-xs gap-1.5">
              <Phone className="h-3.5 w-3.5 text-emerald-500" />
              WhatsApp Review Booster
            </TabsTrigger>
            <TabsTrigger value="whatsapp" className="text-xs gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-emerald-500" />
              WhatsApp Automations
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Building2 className="h-3.5 w-3.5" />
            <span>Target: <strong>{DEMO_BUSINESS.name}</strong> ({DEMO_BUSINESS.location})</span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: AUTOMATIONS LIST */}
        {/* ========================================================================= */}
        <TabsContent value="automations" className="space-y-4 m-0">
          {/* Filters Bar */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="relative">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search automations..."
                  className="h-8 text-xs w-56 pl-3 bg-card"
                />
              </div>
              <div className="flex items-center gap-1 border border-border rounded-lg p-0.5 bg-card">
                {["all", "active", "paused"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={cn(
                      "px-2.5 py-1 rounded text-[11px] font-medium capitalize transition-colors",
                      statusFilter === st
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Showing {filteredAutomations.length} of {automations.length} automations
            </p>
          </div>

          {/* Automations Cards */}
          <div className="space-y-3">
            {filteredAutomations.map((auto) => {
              const isRunning = runningId === auto.id;
              const hasDraftAction = auto.actions.some((a) => a.type === "ai_reply_draft" || a.requireApproval);

              return (
                <Card
                  key={auto.id}
                  className={cn(
                    "border transition-all duration-200 hover:shadow-2xs",
                    auto.status === "active" ? "border-border/80 bg-card" : "border-border/40 bg-muted/20 opacity-80"
                  )}
                >
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                      {/* Left: Info & Badges */}
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h3 className="font-bold text-sm tracking-tight text-foreground">{auto.name}</h3>
                          <Badge
                            variant={auto.status === "active" ? "success" : "secondary"}
                            className="text-[10px] uppercase font-bold"
                          >
                            {auto.status}
                          </Badge>
                          {hasDraftAction && (
                            <Badge variant="warning" className="text-[10px]">
                              Requires Human Approval
                            </Badge>
                          )}
                          <Badge variant="outline" className="text-[10px] text-muted-foreground">
                            {DEMO_BUSINESS.name}
                          </Badge>
                        </div>

                        {auto.description && (
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {auto.description}
                          </p>
                        )}

                        {/* Pipeline Tags */}
                        <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[11px]">
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-300 font-medium border border-blue-500/20">
                            <span>Trigger:</span>
                            <strong>{getTriggerLabel(auto.triggerType)}</strong>
                          </div>

                          <ArrowRight className="h-3 w-3 text-muted-foreground" />

                          {auto.actions.map((act, idx) => (
                            <div
                              key={idx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-700 dark:text-purple-300 font-medium border border-purple-500/20"
                            >
                              <span>Action:</span>
                              <strong>
                                {act.type === "ai_reply_publish" && `AI Auto-Reply (${act.tone || "friendly"})`}
                                {act.type === "ai_reply_draft" && `AI Draft (${act.tone || "apologetic"})`}
                                {act.type === "ai_post_publish" && `Publish GBP Post (${act.postType || "OFFER"})`}
                                {act.type === "whatsapp_review_request" && "WhatsApp 1-Tap Review Link"}
                                {act.type === "notify_admin" && "Admin Alert"}
                                {act.type === "audit_log" && "Audit Log"}
                              </strong>
                            </div>
                          ))}
                        </div>

                        {/* Run Metadata */}
                        <div className="flex items-center gap-4 text-[11px] text-muted-foreground pt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Last run: {auto.lastRunAt ? new Date(auto.lastRunAt).toLocaleDateString() : "Never"}
                          </span>
                          <span>•</span>
                          <span>Total Runs: <strong>{auto.runCount || 0}</strong></span>
                          <span>•</span>
                          <span>Next: {auto.nextRunAt || "Continuous"}</span>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-2 flex-shrink-0 w-full lg:w-auto justify-end border-t lg:border-t-0 pt-3 lg:pt-0 border-border">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleToggleStatus(auto)}
                          className="h-8 text-xs px-2.5"
                          title={auto.status === "active" ? "Pause Automation" : "Activate Automation"}
                        >
                          <Power className={cn("h-3.5 w-3.5 mr-1.5", auto.status === "active" ? "text-emerald-500" : "text-muted-foreground")} />
                          {auto.status === "active" ? "Pause" : "Activate"}
                        </Button>

                        <Button
                          size="sm"
                          variant="default"
                          disabled={isRunning}
                          onClick={() => handleRunNow(auto)}
                          className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-2xs"
                        >
                          {isRunning ? (
                            <>
                              <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                              Running...
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5 mr-1.5 fill-current" />
                              Run Now
                            </>
                          )}
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditModal(auto)}
                          className="h-8 w-8 p-0"
                          title="Edit Automation"
                        >
                          <Edit className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(auto.id)}
                          className="h-8 w-8 p-0 hover:bg-rose-500/10 hover:border-rose-500/30"
                          title="Delete Automation"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* ========================================================================= */}
        {/* TAB 2: APPROVAL QUEUE (Human in the loop for sensitive reviews) */}
        {/* ========================================================================= */}
        <TabsContent value="approvals" className="space-y-4 m-0">
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Human-in-the-Loop Safety Gate Active</p>
              <p className="mt-0.5 text-muted-foreground leading-relaxed">
                Critical and sensitive reviews (2 stars or below) are drafted by AI with extreme care and placed here for owner verification. No negative response goes live without explicit human approval.
              </p>
            </div>
          </div>

          {approvals.length === 0 ? (
            <Card className="p-12 text-center border-dashed">
              <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-2 opacity-80" />
              <h3 className="font-bold text-sm">Approval Queue is Clear</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                No review responses are currently awaiting owner approval. All automated rules are healthy.
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              {approvals.map((appr) => {
                const currentText = editingReplyText[appr.id] ?? appr.suggestedReply;
                const isPublishing = publishingApprovalId === appr.id;

                return (
                  <Card key={appr.id} className="border-2 border-amber-500/30 bg-card shadow-xs overflow-hidden">
                    <div className="bg-amber-500/15 px-4 py-2.5 border-b border-amber-500/20 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="destructive" className="text-[10px]">
                          {appr.reviewRating} ★ Review Received
                        </Badge>
                        <span className="text-xs font-semibold text-foreground">Rule: {appr.automationName}</span>
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {new Date(appr.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <CardContent className="p-5 space-y-4">
                      {/* Original Review Box */}
                      <div className="p-3.5 rounded-xl bg-muted/40 border border-border/80 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-foreground">{appr.reviewerName}</span>
                          <div className="flex items-center text-amber-500 text-xs">
                            {Array.from({ length: appr.reviewRating }).map((_, i) => (
                              <Star key={i} className="h-3.5 w-3.5 fill-amber-500" />
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground italic leading-relaxed">
                          "{appr.reviewComment}"
                        </p>
                      </div>

                      {/* AI Generated Response (Editable) */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-bold flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5 text-purple-500" />
                            AI-Suggested Owner Reply (Tone: {appr.tone.toUpperCase()})
                          </Label>
                          <span className="text-[11px] text-muted-foreground">
                            You can edit this before publishing to Google
                          </span>
                        </div>
                        <Textarea
                          value={currentText}
                          onChange={(e) =>
                            setEditingReplyText((prev) => ({ ...prev, [appr.id]: e.target.value }))
                          }
                          rows={4}
                          className="text-xs leading-relaxed font-sans bg-background border-border"
                        />
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRejectApproval(appr.id)}
                          className="h-8 text-xs text-rose-600 hover:bg-rose-500/10"
                        >
                          Reject / Dismiss
                        </Button>

                        <Button
                          size="sm"
                          disabled={isPublishing}
                          onClick={() => handleApprovePublish(appr)}
                          className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-2xs"
                        >
                          {isPublishing ? (
                            <>
                              <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                              Publishing to Google...
                            </>
                          ) : (
                            <>
                              <Check className="h-3.5 w-3.5 mr-1.5" />
                              Approve & Publish to Google Business Profile
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* ========================================================================= */}
        {/* TAB 3: EXECUTION LOGS (Forensic Step-by-Step Traces) */}
        {/* ========================================================================= */}
        <TabsContent value="logs" className="space-y-4 m-0">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Every automated execution is recorded with full pipeline step verification and duration metrics.
            </p>
          </div>

          <div className="space-y-3">
            {runs.map((run) => {
              const isExpanded = expandedLogId === run.id;

              return (
                <Card key={run.id} className="border border-border/80 bg-card overflow-hidden shadow-2xs">
                  <div
                    onClick={() => setExpandedLogId(isExpanded ? null : run.id)}
                    className="p-3.5 sm:p-4 cursor-pointer hover:bg-muted/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant={
                            run.status === "success"
                              ? "success"
                              : run.status === "needs_approval"
                              ? "warning"
                              : "destructive"
                          }
                          className="text-[10px] uppercase font-bold"
                        >
                          {run.status === "needs_approval" ? "Queued in Approvals" : run.status}
                        </Badge>
                        <span className="font-bold text-xs text-foreground">{run.automationName}</span>
                        <span className="text-[11px] text-muted-foreground font-mono">({run.id})</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Triggered: <strong>{run.trigger}</strong> • {new Date(run.createdAt).toLocaleString()} • Duration: <strong>{run.durationMs}ms</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <Badge variant="outline" className="text-[10px]">
                        {run.stepLogs?.length || 0} Steps
                      </Badge>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </div>

                  {/* Expandable Step Trace Detail */}
                  {isExpanded && (
                    <div className="p-4 bg-muted/10 border-t border-border space-y-3 animate-fade-in">
                      <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                        Execution Pipeline Step Trace
                      </p>

                      <div className="space-y-2 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
                        {run.stepLogs?.map((step) => (
                          <div key={step.stepNumber} className="relative pl-8 space-y-1">
                            <span className="absolute left-2 top-1.5 w-3.5 h-3.5 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center text-[8px] font-bold text-primary">
                              {step.stepNumber}
                            </span>
                            <div className="p-2.5 rounded-lg bg-card border border-border text-xs space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-foreground">{step.name}</span>
                                <div className="flex items-center gap-1.5">
                                  <Badge
                                    variant={
                                      step.status === "success"
                                        ? "success"
                                        : step.status === "pending_approval"
                                        ? "warning"
                                        : "destructive"
                                    }
                                    className="text-[9px]"
                                  >
                                    {step.status}
                                  </Badge>
                                  <span className="text-[10px] text-muted-foreground font-mono">{step.durationMs}ms</span>
                                </div>
                              </div>

                              {step.output && (
                                <pre className="p-2 rounded bg-muted/40 text-[10px] text-muted-foreground font-mono overflow-x-auto">
                                  {JSON.stringify(step.output, null, 2)}
                                </pre>
                              )}
                              {step.error && (
                                <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                                  Error: {step.error}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* ========================================================================= */}
        {/* TAB 4: WHATSAPP REVIEW BOOSTER & SCHEDULES (Preserved existing feature) */}
        {/* ========================================================================= */}
        <TabsContent value="booster" className="space-y-6 m-0">
          {/* Section 1: How Google & WhatsApp Combine */}
          <Card className="border-2 border-primary/20 bg-gradient-to-r from-blue-50/40 via-emerald-50/20 to-transparent dark:from-blue-950/20 dark:via-emerald-950/10 dark:to-transparent">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Zap className="h-5 w-5 text-amber-500" />
                How Google & WhatsApp Combine (Using Only a Customer Phone Number)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground leading-relaxed">
                You do <strong>not</strong> need a customer's email or Google account to get reviews or send updates. With just their <strong>mobile phone number</strong>, this automated loop turns every customer visit into a 5-star Google review and repeat booking:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="p-3 bg-card rounded-xl border border-border shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center">1</span>
                    <Phone className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <p className="text-xs font-bold text-foreground">Customer Phone Number</p>
                  <p className="text-[11px] text-muted-foreground">Customer books a slot via WhatsApp AI or visits your salon.</p>
                </div>

                <div className="p-3 bg-card rounded-xl border border-border shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center">2</span>
                    <MessageSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <p className="text-xs font-bold text-foreground">Auto WhatsApp Message</p>
                  <p className="text-[11px] text-muted-foreground">1 hour after visit, system sends a WhatsApp review request to their phone number.</p>
                </div>

                <div className="p-3 bg-card rounded-xl border border-border shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="w-6 h-6 rounded-full bg-blue-500/15 text-blue-800 dark:text-blue-300 text-xs font-bold flex items-center justify-center">3</span>
                    <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                  </div>
                  <p className="text-xs font-bold text-foreground">1-Tap Google Review</p>
                  <p className="text-[11px] text-muted-foreground">Customer taps direct link in WhatsApp → Google Maps opens 5-star review modal with 1 click.</p>
                </div>

                <div className="p-3 bg-card rounded-xl border border-border shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="w-6 h-6 rounded-full bg-purple-500/15 text-purple-800 dark:text-purple-300 text-xs font-bold flex items-center justify-center">4</span>
                    <Sparkles className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  </div>
                  <p className="text-xs font-bold text-foreground">AI Auto-Reply & Rank Boost</p>
                  <p className="text-[11px] text-muted-foreground">Our AI generates and publishes the response on Google, pushing your local search ranking higher.</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Live Simulator */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Phone className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Test 1-Click Google Review Request via Phone
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-xs">Customer Name</Label>
                  <Input
                    value={testName}
                    onChange={(e) => setTestName(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                    className="h-8 text-xs bg-background"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Customer Mobile Phone Number</Label>
                  <Input
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="+44 7700 900456"
                    className="h-8 text-xs bg-background font-mono"
                  />
                </div>

                <Button
                  onClick={handleSendTestBooster}
                  disabled={isSendingBooster}
                  className="w-full text-xs h-9 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-2xs"
                >
                  {isSendingBooster ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 mr-2 animate-spin" />
                      Dispatching WhatsApp Template...
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5 mr-2" />
                      Send WhatsApp Google Review Request Now
                    </>
                  )}
                </Button>

                {boosterSuccess && (
                  <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-medium flex items-center gap-2 animate-fade-in">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                    WhatsApp Google Review Request dispatched to {testPhone}!
                  </div>
                )}
              </CardContent>
            </Card>

            {/* WhatsApp Message Preview */}
            <Card className="border border-border flex flex-col justify-between overflow-hidden bg-muted/20">
              <div className="p-3 bg-emerald-700 text-white text-xs font-semibold flex items-center justify-between">
                <span>Customer Phone Preview (WhatsApp)</span>
                <Badge variant="outline" className="text-[9px] text-white border-white/30">Delivered</Badge>
              </div>

              <div className="p-4 space-y-3">
                <div className="bg-card rounded-xl rounded-tl-none p-3.5 text-xs text-foreground shadow-2xs border border-border max-w-[90%] space-y-2">
                  <p className="font-semibold text-emerald-600 dark:text-emerald-400">{DEMO_BUSINESS.name}</p>
                  <p className="leading-relaxed">
                    Hi {testName}! ✨ Thank you for visiting {DEMO_BUSINESS.name} today. We hope you loved your service!
                  </p>
                  <p className="leading-relaxed text-muted-foreground">
                    Would you take 30 seconds to share your experience on Google? It helps our small business tremendously! ⭐⭐⭐⭐⭐
                  </p>
                  <div className="pt-2 border-t border-border">
                    <a
                      href="#"
                      onClick={(e) => e.preventDefault()}
                      className="block w-full py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 font-semibold text-center rounded-lg text-xs border border-blue-500/20"
                    >
                      ⭐ Tap to Leave 5-Star Google Review
                    </a>
                  </div>
                  <div className="flex items-center justify-end gap-1 text-[9px] text-muted-foreground mt-1">
                    <span>Just now</span>
                    <CheckCheck className="h-3 w-3 text-blue-500" />
                  </div>
                </div>
              </div>

              <div className="p-3 bg-card border-t border-border text-[11px] text-muted-foreground flex items-center justify-between">
                <span>Direct Google Review URL generated</span>
                <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400">g.page/r/abcsalon/review</span>
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="whatsapp" className="space-y-4 m-0">
          <WhatsAppAutomationPanel />
        </TabsContent>
      </Tabs>

      {/* ========================================================================= */}
      {/* AUTOMATION BUILDER / EDIT MODAL */}
      {/* ========================================================================= */}
      <Dialog open={isBuilderOpen} onOpenChange={setIsBuilderOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-amber-500" />
              {editingAutomation ? "Edit Automation Rule" : "Create Google Business Automation"}
            </DialogTitle>
            <DialogDescription>
              Configure triggers, rating conditions, and automated GBP actions.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* 1. Basics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Automation Name</Label>
                <Input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Auto-Reply to 5-Star Reviews"
                  className="h-8 text-xs bg-background"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Target Location</Label>
                <Input
                  disabled
                  value={`${DEMO_BUSINESS.name} (${DEMO_BUSINESS.location})`}
                  className="h-8 text-xs bg-muted/40 font-medium"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Description</Label>
              <Input
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Brief summary of what this automation does..."
                className="h-8 text-xs bg-background"
              />
            </div>

            {/* 2. Trigger Type */}
            <div className="space-y-1.5 border-t border-border pt-3">
              <Label className="text-xs font-bold">1. Select Trigger Event</Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { type: "positive_review", label: "5-Star Review Received", desc: "Positive review >= 4-5 stars" },
                  { type: "negative_review", label: "Negative Review Shield", desc: "Critical feedback <= 2 stars" },
                  { type: "review_keyword", label: "Review Keyword Match", desc: "Contains specific terms" },
                  { type: "new_review", label: "Any New Review", desc: "All incoming Google reviews" },
                  { type: "recurring_post", label: "Weekly Scheduled Post", desc: "Auto-publish GBP promotional updates" },
                  { type: "profile_health", label: "Profile Health Alert", desc: "Unanswered reviews / score drop" },
                ].map((trig) => (
                  <button
                    key={trig.type}
                    type="button"
                    onClick={() => setFormTriggerType(trig.type as any)}
                    className={cn(
                      "p-2.5 rounded-xl border text-left transition-all space-y-0.5",
                      formTriggerType === trig.type
                        ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary"
                        : "border-border bg-card hover:bg-muted/30 text-muted-foreground"
                    )}
                  >
                    <p className="text-xs font-bold text-foreground">{trig.label}</p>
                    <p className="text-[10px] text-muted-foreground">{trig.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Conditions */}
            <div className="space-y-2 border-t border-border pt-3">
              <Label className="text-xs font-bold">2. Conditions & Filters</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-muted/20 border border-border">
                {formTriggerType === "review_keyword" && (
                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-[11px]">Keywords (comma-separated)</Label>
                    <Input
                      value={formKeywords}
                      onChange={(e) => setFormKeywords(e.target.value)}
                      placeholder="e.g. keratin, bridal, luxury, wait time"
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                )}

                {["positive_review", "review_rating_below"].includes(formTriggerType) && (
                  <div className="space-y-1">
                    <Label className="text-[11px]">Minimum Star Rating</Label>
                    <select
                      value={formMinRating}
                      onChange={(e) => setFormMinRating(Number(e.target.value))}
                      className="w-full h-8 text-xs rounded-lg border border-border bg-background px-2"
                    >
                      <option value={5}>5 Stars Only</option>
                      <option value={4}>4 Stars and above</option>
                      <option value={3}>3 Stars and above</option>
                    </select>
                  </div>
                )}

                {["negative_review", "review_rating_below"].includes(formTriggerType) && (
                  <div className="space-y-1">
                    <Label className="text-[11px]">Maximum Star Rating (Critical)</Label>
                    <select
                      value={formMaxRating}
                      onChange={(e) => setFormMaxRating(Number(e.target.value))}
                      className="w-full h-8 text-xs rounded-lg border border-border bg-background px-2"
                    >
                      <option value={1}>1 Star Only</option>
                      <option value={2}>2 Stars and below</option>
                      <option value={3}>3 Stars and below</option>
                    </select>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2 sm:col-span-2">
                  <input
                    type="checkbox"
                    id="unrepliedOnly"
                    checked={formOnlyUnreplied}
                    onChange={(e) => setFormOnlyUnreplied(e.target.checked)}
                    className="rounded border-border"
                  />
                  <label htmlFor="unrepliedOnly" className="text-xs text-foreground font-medium cursor-pointer">
                    Only trigger for reviews that haven't been replied to yet
                  </label>
                </div>
              </div>
            </div>

            {/* 4. Action Pipeline */}
            <div className="space-y-2 border-t border-border pt-3">
              <Label className="text-xs font-bold">3. Automated Actions Pipeline</Label>

              <div className="space-y-3 p-3 rounded-xl bg-muted/20 border border-border">
                <div className="space-y-1">
                  <Label className="text-[11px]">Action Type</Label>
                  <select
                    value={formActionType}
                    onChange={(e) => {
                      const val = e.target.value as AutomationActionType;
                      setFormActionType(val);
                      if (val === "ai_reply_draft") setFormRequireApproval(true);
                      if (val === "ai_reply_publish") setFormRequireApproval(false);
                    }}
                    className="w-full h-8 text-xs rounded-lg border border-border bg-background px-2"
                  >
                    <option value="ai_reply_publish">AI Generate Reply & Publish Instantly to Google</option>
                    <option value="ai_reply_draft">AI Generate Draft & Require Human Owner Approval</option>
                    <option value="ai_post_publish">AI Generate & Publish Local Post on Google Business</option>
                    <option value="whatsapp_review_request">Dispatch WhatsApp 1-Tap Google Review Request</option>
                  </select>
                </div>

                {/* Options for AI Review Reply */}
                {formActionType.startsWith("ai_reply") && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <Label className="text-[11px]">AI Tone Voice</Label>
                      <select
                        value={formTone}
                        onChange={(e) => setFormTone(e.target.value as ReviewTone)}
                        className="w-full h-8 text-xs rounded-lg border border-border bg-background px-2 capitalize"
                      >
                        <option value="friendly">Friendly & Welcoming</option>
                        <option value="professional">Professional & Crisp</option>
                        <option value="warm">Warm & Grateful</option>
                        <option value="premium">Premium & Sophisticated</option>
                        <option value="apologetic">Apologetic & High-Care</option>
                        <option value="short">Short (Under 40 Words)</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px]">Language</Label>
                      <select
                        value={formLanguage}
                        onChange={(e) => setFormLanguage(e.target.value)}
                        className="w-full h-8 text-xs rounded-lg border border-border bg-background px-2"
                      >
                        <option value="English">English</option>
                        <option value="Spanish">Spanish</option>
                        <option value="French">French</option>
                        <option value="German">German</option>
                      </select>
                    </div>

                    <div className="col-span-2 flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id="requireApproval"
                        checked={formRequireApproval}
                        onChange={(e) => setFormRequireApproval(e.target.checked)}
                        className="rounded border-border"
                      />
                      <label htmlFor="requireApproval" className="text-xs text-foreground font-medium cursor-pointer">
                        Hold in Human Approval Queue before publishing (Recommended for sensitive reviews)
                      </label>
                    </div>
                  </div>
                )}

                {/* Options for AI Post */}
                {formActionType === "ai_post_publish" && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1 col-span-2">
                      <Label className="text-[11px]">Post Marketing Topic / Offer</Label>
                      <Input
                        value={formPostTopic}
                        onChange={(e) => setFormPostTopic(e.target.value)}
                        placeholder="e.g. Friday Blowdry Special 20% Off"
                        className="h-8 text-xs bg-background"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Post Type</Label>
                      <select
                        value={formPostType}
                        onChange={(e) => setFormPostType(e.target.value as PostType)}
                        className="w-full h-8 text-xs rounded-lg border border-border bg-background px-2"
                      >
                        <option value="OFFER">OFFER</option>
                        <option value="UPDATE">UPDATE</option>
                        <option value="EVENT">EVENT</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Call to Action (CTA)</Label>
                      <select
                        value={formPostCta}
                        onChange={(e) => setFormPostCta(e.target.value as PostCTA)}
                        className="w-full h-8 text-xs rounded-lg border border-border bg-background px-2"
                      >
                        <option value="BOOK">BOOK (Book Online)</option>
                        <option value="CALL">CALL (Call Business)</option>
                        <option value="LEARN_MORE">LEARN_MORE</option>
                        <option value="ORDER">ORDER</option>
                      </select>
                    </div>
                  </div>
                )}

                {formActionType === "whatsapp_review_request" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <Label className="text-[11px]">Approved WhatsApp Template Name</Label>
                      <Input
                        value={formWhatsAppTemplate}
                        onChange={(e) => setFormWhatsAppTemplate(e.target.value)}
                        placeholder="e.g. google_review_request"
                        className="h-8 text-xs bg-background"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Customer Phone (E.164)</Label>
                      <Input
                        value={formWhatsAppPhone}
                        onChange={(e) => setFormWhatsAppPhone(e.target.value)}
                        placeholder="+447700900123"
                        className="h-8 text-xs bg-background font-mono"
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground sm:col-span-2">
                      The existing WhatsApp template sender is used. Demo sends are logged as failed; Meta acceptance does not confirm delivery.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsBuilderOpen(false)} className="text-xs">
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSaveAutomation}
              className="text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
            >
              {editingAutomation ? "Update Automation" : "Save & Activate Automation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
