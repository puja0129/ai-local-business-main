"use client";

import { useState, useEffect } from "react";
import type { Review } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ReviewCard } from "./review-card";
import { MessageSquare, RefreshCw, Sparkles, CheckCircle2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

type FilterTab = "all" | "unanswered" | "5" | "4" | "3" | "2" | "1";

export function ReviewsClient() {
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [businessInfo, setBusinessInfo] = useState({
    name: "Radha Krishna Marketing LTD",
    category: "Physiotherapy center in Rajkot, Gujarat",
  });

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
          name: bizData.business.name || "My Business",
          category: bizData.business.category || "Local Business",
        });
      }

      if (revData.reviews) {
        setReviews(revData.reviews);
        setSyncNotice(
          revData.reviews.length > 0
            ? `Successfully synchronized ${revData.reviews.length} reviews from Google Business Profile.`
            : "No Google reviews found yet for this account."
        );
      }
    } catch (err) {
      setSyncNotice("Failed to sync reviews from Google. Please ensure Google OAuth is connected.");
    } finally {
      setIsFetching(false);
      setTimeout(() => setSyncNotice(null), 5000);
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
          <h1 className="text-2xl font-bold tracking-tight">AI Review Reply</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage, generate natural AI replies, and publish responses to Google reviews.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/automations">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
            >
              <Zap className="h-3.5 w-3.5 mr-1.5 text-amber-500 fill-amber-500" />
              Auto-Pilot Hub
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchRealReviews}
            disabled={isFetching}
            className="h-8 text-xs"
          >
            {isFetching ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Syncing Reviews...
              </>
            ) : (
              <>
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                Sync GBP Reviews
              </>
            )}
          </Button>
        </div>
      </div>

      {syncNotice && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
          <span>{syncNotice}</span>
        </div>
      )}

      {/* KPI Banners */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Total Reviews</p>
            <p className="text-xl font-bold mt-0.5">{reviews.length}</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-sm">
            ⭐ 4.7
          </div>
        </div>

        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">Needs Attention</p>
            <p className="text-xl font-bold text-amber-900 dark:text-amber-200 mt-0.5">{unansweredCount} Unanswered</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-center">
            <MessageSquare className="h-4 w-4" />
          </div>
        </div>

        <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Response Rate</p>
            <p className="text-xl font-bold text-emerald-900 dark:text-emerald-200 mt-0.5">
              {Math.round((repliedCount / Math.max(reviews.length, 1)) * 100)}%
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
                <div className="text-center py-14 border border-dashed border-border rounded-xl text-muted-foreground bg-muted/10">
                  <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm font-medium">No reviews in this category.</p>
                </div>
              ) : (
                filteredReviews.map((review) => (
                  <ReviewCard
                    key={review.id}
                    review={review}
                    businessName={businessInfo.name}
                    businessCategory={businessInfo.category}
                    onReplyPublished={handleReplyPublished}
                  />
                ))
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
