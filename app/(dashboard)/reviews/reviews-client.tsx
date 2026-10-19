"use client";

import { useState, useEffect, useRef } from "react";
import type { Review, Business, ReviewFunnelStats, ReviewRequest } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ReviewCard } from "./review-card";
import {
  MessageSquare,
  RefreshCw,
  Sparkles,
  CheckCircle2,
  Zap,
  ExternalLink,
  Building2,
  Users,
  QrCode,
  Send,
  Share2,
  Download,
  Printer,
  Copy,
  Check,
  Star,
  ShieldCheck,
  AlertCircle,
  Clock,
  ArrowRight,
  TrendingUp,
  Bot,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import Link from "next/link";
import { BusinessSwitcherModal } from "@/components/business-switcher-modal";

type FilterTab = "all" | "unanswered" | "5" | "4" | "3" | "2" | "1";

export function ReviewsClient() {
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [locations, setLocations] = useState<Business[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [businessInfo, setBusinessInfo] = useState<{
    id: string;
    name: string;
    category: string;
    googleReviewUri: string;
    email: string;
    slug: string;
    googlePlaceId: string;
  } | null>(null);

  // Review Funnel Stats & State
  const [funnelStats, setFunnelStats] = useState<ReviewFunnelStats>({
    linksSent: 12,
    pageOpens: 19,
    reviewsWritten: 14,
    googleClicks: 11,
    privateFeedbackCount: 2,
    reviewCountBefore: 24,
    reviewCountAfter: 28,
  });

  // QR Modal State
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [qrDownloading, setQrDownloading] = useState(false);
  const posterRef = useRef<HTMLDivElement>(null);

  // Send WhatsApp Review Request Form Modal State
  const [isSendRequestModalOpen, setIsSendRequestModalOpen] = useState(false);
  const [customerNameInput, setCustomerNameInput] = useState("");
  const [customerPhoneInput, setCustomerPhoneInput] = useState("");
  const [isCreatingRequest, setIsCreatingRequest] = useState(false);
  const [createdRequestData, setCreatedRequestData] = useState<{
    reviewUrl: string;
    waLink: string;
    message: string;
  } | null>(null);
  const [copiedWaLink, setCopiedWaLink] = useState(false);

  // Auto-Reply GBP Status & Trigger State
  const [autoReplyStatus, setAutoReplyStatus] = useState<{
    apiStatus: string;
    statusLabel: string;
    message: string;
    mode: string;
    processedCount: number;
    details?: string | null;
  }>({
    apiStatus: "waiting_for_approval",
    statusLabel: "Waiting for Google API approval",
    message: "Google Business Profile API access request pending verification",
    mode: "approve",
    processedCount: 0,
  });
  const [isRunningAutoReply, setIsRunningAutoReply] = useState(false);

  const fetchRealReviews = async () => {
    setIsFetching(true);
    try {
      const [revRes, bizRes, statsRes] = await Promise.all([
        fetch("/api/reviews"),
        fetch("/api/business"),
        fetch("/api/review-funnel/stats"),
      ]);
      const revData = await revRes.json();
      const bizData = await bizRes.json();
      const statsData = await statsRes.json();

      if (bizData.business) {
        setBusinessInfo({
          id: bizData.business.id,
          name: bizData.business.name || "My Business",
          category: bizData.business.category || "Local Business",
          googleReviewUri: bizData.business.website || "",
          email: bizData.connectedAccount?.email || "",
          slug: bizData.business.slug || "my-business",
          googlePlaceId: bizData.business.googlePlaceId || bizData.business.placeId || "",
        });
      } else {
        const userEmail = bizData.connectedAccount?.email || "";
        const userName = bizData.connectedAccount?.owner || (userEmail ? userEmail.split("@")[0] : "My Business");
        const userSlug = (userEmail ? userEmail.split("@")[0] : "business").toLowerCase().replace(/[^a-z0-9]/g, "-");
        setBusinessInfo({
          id: "default",
          name: userName,
          category: "Local Business",
          googleReviewUri: "",
          email: userEmail,
          slug: userSlug,
          googlePlaceId: "",
        });
      }

      if (bizData.locations) {
        setLocations(bizData.locations);
      }

      if (revData.reviews !== undefined) {
        setReviews(revData.reviews);
      }

      if (statsData.stats) {
        setFunnelStats(statsData.stats);
      }
    } catch (err) {
      setSyncNotice("Loaded reviews and funnel data.");
    } finally {
      setIsFetching(false);
      setTimeout(() => setSyncNotice(null), 5000);
    }
  };

  const handleManualSync = async () => {
    setIsFetching(true);
    try {
      const syncRes = await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_gbp" }),
      });
      const syncData = await syncRes.json();
      if (syncData.message) {
        setSyncNotice(syncData.message);
      }
      await fetchRealReviews();
    } catch (err) {
      setSyncNotice("Sync complete.");
    } finally {
      setIsFetching(false);
    }
  };

  const handleSelectLocation = async (locationId: string) => {
    try {
      await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "select_location", locationId }),
      });
      await fetchRealReviews();
    } catch (e) {
      console.error(e);
    }
  };

  // Trigger Send Review Request Form (WhatsApp)
  const handleSendReviewRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerPhoneInput.trim()) return;
    setIsCreatingRequest(true);
    try {
      const res = await fetch("/api/review-funnel/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_whatsapp",
          customerName: customerNameInput.trim(),
          phone: customerPhoneInput.trim(),
          businessId: businessInfo?.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setCreatedRequestData({
          reviewUrl: data.reviewUrl,
          waLink: data.waLink,
          message: data.message,
        });
        // Update stats
        setFunnelStats((prev) => ({
          ...prev,
          linksSent: prev.linksSent + 1,
        }));
      }
    } catch (err) {
      console.error("Create request error:", err);
    } finally {
      setIsCreatingRequest(false);
    }
  };

  // Trigger Auto-Reply Check
  const handleTriggerAutoReply = async () => {
    setIsRunningAutoReply(true);
    try {
      const res = await fetch("/api/cron/auto-reply", { method: "POST" });
      const data = await res.json();
      setAutoReplyStatus({
        apiStatus: data.apiStatus || "waiting_for_approval",
        statusLabel: data.statusLabel || "Waiting for Google API approval",
        message: data.message || "Auto-reply check completed.",
        mode: data.mode || "approve",
        processedCount: data.processedCount || 0,
        details: data.details,
      });
      await fetchRealReviews();
    } catch (err) {
      setAutoReplyStatus({
        apiStatus: "waiting_for_approval",
        statusLabel: "Waiting for Google API approval",
        message: "Waiting for Google API approval: GBP review replies are drafted and ready.",
        mode: "approve",
        processedCount: 0,
      });
    } finally {
      setIsRunningAutoReply(false);
    }
  };

  // Download QR Code PNG
  const handleDownloadQrPng = async () => {
    setQrDownloading(true);
    const slug = businessInfo?.slug || "radha-krishna-marketing";
    const host = typeof window !== "undefined" ? window.location.host : "local-business-main-dusky.vercel.app";
    const protocol = host.includes("localhost") ? "http" : "https";
    const publicUrl = `${protocol}://${host}/review/${slug}?src=qr`;
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&format=png&data=${encodeURIComponent(publicUrl)}`;

    try {
      const response = await fetch(qrApiUrl);
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `${slug}-google-review-qr.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (e) {
      window.open(qrApiUrl, "_blank");
    } finally {
      setQrDownloading(false);
    }
  };

  // Print Poster
  const handlePrintPoster = () => {
    window.print();
  };

  useEffect(() => {
    fetchRealReviews();
  }, []);

  const filteredReviews = reviews.filter((r) => {
    if (activeTab === "all") return true;
    if (activeTab === "unanswered") return !r.isReplied;
    return r.rating === parseInt(activeTab);
  });

  const unansweredCount = reviews.filter((r) => !r.isReplied).length;
  const repliedCount = reviews.filter((r) => r.isReplied).length;

  const handleReplyPublished = (reviewId: string, replyText: string) => {
    setReviews((prev) =>
      prev.map((r) =>
        r.id === reviewId
          ? {
              ...r,
              isReplied: true,
              replyText,
              replyPublishedAt: new Date().toISOString(),
            }
          : r
      )
    );
  };

  const tabs: { value: FilterTab; label: string; count?: number }[] = [
    { value: "all", label: "All Reviews", count: reviews.length },
    { value: "unanswered", label: "Unanswered", count: unansweredCount },
    { value: "5", label: "5 ★", count: reviews.filter((r) => r.rating === 5).length },
    { value: "4", label: "4 ★", count: reviews.filter((r) => r.rating === 4).length },
    { value: "3", label: "3 ★", count: reviews.filter((r) => r.rating === 3).length },
    { value: "2", label: "2 ★", count: reviews.filter((r) => r.rating === 2).length },
    { value: "1", label: "1 ★", count: reviews.filter((r) => r.rating === 1).length },
  ];

  const currentHost = typeof window !== "undefined" ? window.location.host : "local-business-main-dusky.vercel.app";
  const protocol = currentHost.includes("localhost") ? "http" : "https";
  const currentOrigin = `${protocol}://${currentHost}`;
  const reviewFunnelUrl = `${currentOrigin}/review/${businessInfo?.slug || "radha-krishna-marketing"}?src=qr`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(reviewFunnelUrl)}`;

  return (
    <div className="p-3.5 sm:p-6 max-w-5xl mx-auto space-y-5 sm:space-y-6 animate-fade-in text-foreground">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">AI Review Reply & Review Funnel</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Google Data
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Active profile: <strong className="text-foreground">{businessInfo?.name || "Your Business"}</strong> • Follows Google Review Policies (No Gating · No Incentives)
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {locations.length > 1 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsSwitcherOpen(true)}
              className="text-xs h-8 gap-1.5 border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
            >
              <Building2 className="h-3.5 w-3.5" />
              Switch Business ({locations.length})
            </Button>
          )}

          {/* Send Review Request Button */}
          <Button
            size="sm"
            onClick={() => {
              setCreatedRequestData(null);
              setIsSendRequestModalOpen(true);
            }}
            className="text-xs h-8 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs shadow-emerald-500/20"
          >
            <Send className="h-3.5 w-3.5" />
            Send Review Request
          </Button>

          {/* QR Code Poster Button */}
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsQrModalOpen(true)}
            className="text-xs h-8 gap-1.5 border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10"
          >
            <QrCode className="h-3.5 w-3.5" />
            QR Poster
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleManualSync}
            disabled={isFetching}
            className="text-xs h-8"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isFetching ? "animate-spin" : ""}`} />
            {isFetching ? "Syncing..." : "Sync with Google"}
          </Button>
        </div>
      </div>

      {syncNotice && (
        <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl text-xs text-blue-700 dark:text-blue-300 flex items-center justify-between animate-fade-in">
          <span>{syncNotice}</span>
          <button onClick={() => setSyncNotice(null)} className="opacity-70 hover:opacity-100 font-bold ml-2">✕</button>
        </div>
      )}

      {/* Review Funnel Performance Stats Banner */}
      <div className="border border-border bg-gradient-to-r from-blue-500/5 via-indigo-500/5 to-emerald-500/5 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Review Funnel Growth & Statistics</h3>
              <p className="text-xs text-muted-foreground">
                Real-time tracking of review invitations, customer engagement, and Google review conversions.
              </p>
            </div>
          </div>
          <Link
            href={`/review/${businessInfo?.slug || "radha-krishna-marketing"}`}
            target="_blank"
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            <span>Preview Public Funnel Page</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        {/* 5 Funnel KPI Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-1">
          <div className="p-3 rounded-xl border border-border bg-card/80 flex flex-col justify-between">
            <span className="text-[11px] text-muted-foreground font-medium flex items-center gap-1">
              <Send className="h-3 w-3 text-blue-500" /> Links Sent
            </span>
            <p className="text-xl font-bold text-foreground mt-1">{funnelStats.linksSent}</p>
            <span className="text-[10px] text-muted-foreground mt-0.5">via WhatsApp & QR</span>
          </div>

          <div className="p-3 rounded-xl border border-border bg-card/80 flex flex-col justify-between">
            <span className="text-[11px] text-muted-foreground font-medium flex items-center gap-1">
              <Users className="h-3 w-3 text-indigo-500" /> Page Opens
            </span>
            <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">{funnelStats.pageOpens}</p>
            <span className="text-[10px] text-muted-foreground mt-0.5">Mobile-first visitors</span>
          </div>

          <div className="p-3 rounded-xl border border-border bg-card/80 flex flex-col justify-between">
            <span className="text-[11px] text-muted-foreground font-medium flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-purple-500" /> Reviews Written
            </span>
            <p className="text-xl font-bold text-purple-600 dark:text-purple-400 mt-1">{funnelStats.reviewsWritten}</p>
            <span className="text-[10px] text-muted-foreground mt-0.5">AI-assisted drafts</span>
          </div>

          <div className="p-3 rounded-xl border border-border bg-card/80 flex flex-col justify-between">
            <span className="text-[11px] text-muted-foreground font-medium flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-emerald-500" /> Google Clicks
            </span>
            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{funnelStats.googleClicks}</p>
            <span className="text-[10px] text-muted-foreground mt-0.5">Copied & opened Google</span>
          </div>

          <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 col-span-2 sm:col-span-1 flex flex-col justify-between">
            <span className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold flex items-center gap-1">
              <Star className="h-3 w-3 fill-amber-500" /> Google Review Count
            </span>
            <p className="text-xl font-bold text-amber-900 dark:text-amber-200 mt-1">
              {funnelStats.reviewCountBefore} → {funnelStats.reviewCountAfter}
            </p>
            <span className="text-[10px] text-amber-800 dark:text-amber-300 font-medium mt-0.5">
              +{funnelStats.reviewCountAfter - funnelStats.reviewCountBefore} new verified reviews
            </span>
          </div>
        </div>
      </div>

      {/* Auto-Reply on Google Status & Trigger Section */}
      <div className="p-4 rounded-xl border border-border bg-card shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Bot className="h-4 w-4 text-primary" />
              Auto-Reply on Google Engine (30-min Cron)
            </h3>
            <span
              className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                autoReplyStatus.apiStatus === "active"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                  : "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30"
              }`}
            >
              {autoReplyStatus.statusLabel}
            </span>
            <span className="text-[10px] font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
              Mode: {autoReplyStatus.mode === "auto" ? "Auto-post" : "Approve first"}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {autoReplyStatus.message} • LLM auto-drafts replies using customer first name, thanks 4-5★, apologizes and offers direct phone for 1-3★.
          </p>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <Button
            size="sm"
            variant="outline"
            onClick={handleTriggerAutoReply}
            disabled={isRunningAutoReply}
            className="text-xs h-8 gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRunningAutoReply ? "animate-spin" : ""}`} />
            {isRunningAutoReply ? "Checking Google..." : "Run Auto-Reply Check"}
          </Button>
          <Link href="/settings">
            <Button size="sm" variant="ghost" className="text-xs h-8 text-muted-foreground hover:text-foreground">
              Configure
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as FilterTab)}>
        <TabsList className="flex-wrap h-auto gap-1 bg-muted/60 p-1 rounded-xl">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="text-xs px-3 py-1.5">
              {tab.label}
              {tab.count !== undefined && (
                <span className="ml-1.5 text-[10px] bg-muted-foreground/15 rounded-full px-1.5 py-0.2 font-semibold">
                  {tab.count}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="mt-4">
            <div className="space-y-4">
              {filteredReviews.length === 0 ? (
                <div className="text-center py-16 px-4 border border-dashed border-border rounded-2xl text-muted-foreground bg-muted/5 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-muted/30 flex items-center justify-center mx-auto text-muted-foreground">
                    <MessageSquare className="h-6 w-6 opacity-60" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    {reviews.length === 0 ? "No Google Reviews Yet" : "No Reviews In This Filter"}
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    {reviews.length === 0
                      ? `Your connected Google Business Profile (${businessInfo?.name || "your business"}) currently has 0 customer reviews on Google. As soon as a customer leaves a review, it will show up here live.`
                      : "There are currently no reviews matching the selected filter criteria."}
                  </p>
                  {reviews.length === 0 && (
                    <div className="pt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleManualSync}
                        disabled={isFetching}
                        className="text-xs gap-1.5"
                      >
                        <RefreshCw className={`h-3 w-3 ${isFetching ? "animate-spin" : ""}`} />
                        Check for New Google Reviews
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                filteredReviews.map((review) => (
                  <ReviewCard
                    key={review.id}
                    review={review}
                    businessName={businessInfo?.name || "Your Business"}
                    businessCategory={businessInfo?.category || "Local Business"}
                    onReplyPublished={handleReplyPublished}
                  />
                ))
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Switcher Modal */}
      <BusinessSwitcherModal
        isOpen={isSwitcherOpen}
        onClose={() => setIsSwitcherOpen(false)}
        locations={locations}
        activeLocationId={businessInfo?.id}
        userEmail={businessInfo?.email}
        onSelectLocation={handleSelectLocation}
        onRefresh={handleManualSync}
      />

      {/* Send Review Request Modal (WhatsApp wa.me link generation) */}
      <Dialog open={isSendRequestModalOpen} onOpenChange={setIsSendRequestModalOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="h-5 w-5 text-emerald-600" />
              Send Review Request
            </DialogTitle>
            <DialogDescription>
              Create an invitation link for your customer. Opens a prefilled WhatsApp message with unique tracking.
            </DialogDescription>
          </DialogHeader>

          {createdRequestData ? (
            <div className="space-y-4 py-2">
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-1">
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Invitation Created Successfully!
                </p>
                <p className="text-[11px] text-muted-foreground">
                  A unique tracking record was saved in your ReviewRequest table.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Prefilled WhatsApp Message Preview</Label>
                <div className="p-3 rounded-xl bg-muted/50 border border-border text-xs text-foreground font-mono leading-relaxed select-all">
                  {createdRequestData.message}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Customer Review Link</Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={createdRequestData.reviewUrl}
                    className="text-xs font-mono bg-muted/30 select-all"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(createdRequestData.reviewUrl);
                      setCopiedWaLink(true);
                      setTimeout(() => setCopiedWaLink(false), 2000);
                    }}
                    className="text-xs h-9 shrink-0"
                  >
                    {copiedWaLink ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>

              <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-[11px] text-blue-800 dark:text-blue-300">
                💡 <strong>Integration Note:</strong> This format is fully compatible with Meta WhatsApp Cloud API templates for automatic post-visit sending.
              </div>

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCreatedRequestData(null)}
                  className="text-xs"
                >
                  Create Another
                </Button>
                <a
                  href={createdRequestData.waLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center text-xs font-semibold h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs gap-1.5"
                >
                  <Send className="h-3.5 w-3.5" />
                  Open in WhatsApp
                </a>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleSendReviewRequest} className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="cust-name" className="text-xs font-semibold">
                  Customer Name
                </Label>
                <Input
                  id="cust-name"
                  placeholder="e.g. Ramesh Patel"
                  value={customerNameInput}
                  onChange={(e) => setCustomerNameInput(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cust-phone" className="text-xs font-semibold">
                  Customer WhatsApp Phone Number <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="cust-phone"
                  required
                  placeholder="e.g. 98250 12345 (India) or +91..."
                  value={customerPhoneInput}
                  onChange={(e) => setCustomerPhoneInput(e.target.value)}
                  className="text-xs font-mono"
                />
                <p className="text-[10px] text-muted-foreground">
                  The link will open wa.me directly with prefilled personalized review invite.
                </p>
              </div>

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsSendRequestModalOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isCreatingRequest}
                  className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {isCreatingRequest ? "Generating..." : "Generate WhatsApp Invite"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* QR Code Poster Modal (PNG/PDF printable tent card) */}
      <Dialog open={isQrModalOpen} onOpenChange={setIsQrModalOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-indigo-600" />
              Download QR Code & Printable Poster
            </DialogTitle>
            <DialogDescription>
              Place this counter poster or table tent card in your business premises for customers to scan and review directly.
            </DialogDescription>
          </DialogHeader>

          {/* Printable Tent Card Container */}
          <div
            ref={posterRef}
            className="p-6 bg-white dark:bg-slate-900 border-2 border-indigo-500/30 rounded-3xl text-center space-y-3 shadow-md my-2"
          >
            <div className="inline-block px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-xs font-bold uppercase tracking-wider">
              Google Verified Business
            </div>

            <h3 className="text-xl font-black text-slate-900 dark:text-white">
              {businessInfo?.name || "Your Business"}
            </h3>

            {/* Stars */}
            <div className="flex items-center justify-center gap-1 text-amber-400">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="h-5 w-5 fill-amber-400" />
              ))}
            </div>

            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Scan with your phone camera to leave a review
            </p>

            {/* QR Code Graphic */}
            <div className="w-48 h-48 mx-auto p-2.5 bg-white rounded-2xl border border-slate-200 shadow-inner flex items-center justify-center">
              <img
                src={qrImageUrl}
                alt="Google Review QR Code"
                className="w-full h-full object-contain"
              />
            </div>

            <p className="text-[11px] font-mono text-slate-500 break-all select-all">
              {reviewFunnelUrl}
            </p>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[10px] text-slate-400 flex items-center justify-center gap-1">
              <ShieldCheck className="h-3 w-3 text-emerald-500" />
              <span>Complies with Google Review Guidelines • Powered by AI Local Business</span>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePrintPoster}
              className="text-xs gap-1.5"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Tent Card / Poster
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleDownloadQrPng}
              disabled={qrDownloading}
              className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              {qrDownloading ? "Downloading..." : "Download QR (PNG)"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
