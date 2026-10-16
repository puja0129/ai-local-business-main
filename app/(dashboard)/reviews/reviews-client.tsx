"use client";

import { useState, useEffect } from "react";
import type { Review, Business } from "@/types";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
  } | null>(null);

  const fetchRealReviews = async () => {
    setIsFetching(true);
    try {
      const [revRes, bizRes] = await Promise.all([
        fetch("/api/reviews"),
        fetch("/api/business"),
      ]);
      const revData = await revRes.json();
      const bizData = await bizRes.json();

      if (bizData.business) {
        setBusinessInfo({
          id: bizData.business.id,
          name: bizData.business.name || "Google Business Profile",
          category: bizData.business.category || "Local Business",
          googleReviewUri: bizData.business.website || "",
          email: bizData.connectedAccount?.email || "",
        });
      } else {
        setBusinessInfo(null);
      }

      if (bizData.locations) {
        setLocations(bizData.locations);
      }

      if (revData.reviews !== undefined) {
        setReviews(revData.reviews);
        if (bizData.business) {
          setSyncNotice(
            revData.reviews.length > 0
              ? `Successfully loaded ${revData.reviews.length} live Google reviews for "${bizData.business.name}".`
              : `0 reviews on Google Business Profile yet for "${bizData.business.name}".`
          );
        }
      }
    } catch (err) {
      setSyncNotice("Failed to sync reviews from Google. Please ensure Google account is connected.");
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
      setSyncNotice("Sync failed. Check your internet connection.");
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

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6 animate-fade-in text-foreground">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">AI Review Reply</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Google Data
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Active profile: <strong className="text-foreground">{businessInfo?.name || (locations.length === 0 ? "No Business Profile Found" : "Loading...")}</strong> • Real reviews from Google Business Profile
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
          <Link href="/automations">
            <Button
              variant="outline"
              size="sm"
              className="bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 text-xs h-8"
            >
              <Zap className="h-3.5 w-3.5 mr-1 text-amber-500 fill-amber-500" />
              Auto-Pilot
            </Button>
          </Link>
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

      {locations.length === 0 && !isFetching && (
        <div className="p-5 border border-dashed border-amber-500/40 rounded-2xl bg-amber-500/10 space-y-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <h3 className="text-sm font-bold text-amber-950 dark:text-amber-100">No Business Profile Found</h3>
          </div>
          <p className="text-xs text-amber-900/80 dark:text-amber-200/80">
            No authorized Google Business Profile locations were discovered for this account. To manage and reply to reviews, please ensure you are signed in with an authorized Google account that owns or manages a verified Business Profile on Google Maps.
          </p>
          <div className="pt-1 flex gap-2">
            <a
              href="https://business.google.com"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-amber-800 dark:text-amber-300 hover:underline flex items-center gap-1"
            >
              Google Business Profile Manager <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}

      {syncNotice && (
        <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl text-xs text-blue-700 dark:text-blue-300 flex items-center justify-between animate-fade-in">
          <span>{syncNotice}</span>
          <button onClick={() => setSyncNotice(null)} className="opacity-70 hover:opacity-100 font-bold ml-2">✕</button>
        </div>
      )}

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-border bg-card shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium">Total Google Reviews</p>
            <p className="text-xl font-bold mt-0.5">{reviews.length}</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
            <MessageSquare className="h-4 w-4" />
          </div>
        </div>

        <div className="p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-indigo-700 dark:text-indigo-400 font-medium">Average Rating</p>
            <p className="text-xl font-bold text-indigo-900 dark:text-indigo-200 mt-0.5">
              {reviews.length > 0
                ? `${(reviews.reduce((acc, r) => acc + (r.rating || 0), 0) / reviews.length).toFixed(1)} ★`
                : "—"}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 flex items-center justify-center">
            <Users className="h-4 w-4" />
          </div>
        </div>

        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">Pending Reply</p>
            <p className="text-xl font-bold text-amber-900 dark:text-amber-200 mt-0.5">{unansweredCount} Unanswered</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-center">
            <MessageSquare className="h-4 w-4" />
          </div>
        </div>

        <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Response Rate</p>
            <p className="text-xl font-bold text-emerald-900 dark:text-emerald-200 mt-0.5">
              {reviews.length > 0 ? Math.round((repliedCount / reviews.length) * 100) : 100}%
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
            <Sparkles className="h-4 w-4" />
          </div>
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
                    businessName={businessInfo?.name || "Google Business Profile"}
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
    </div>
  );
}
