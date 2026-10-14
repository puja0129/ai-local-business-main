"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { RankingKeyword } from "@/types";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  MapPin,
  PlusCircle,
  Info,
  Layers,
  Sparkles,
  Globe,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function RankingsClient() {
  const [keywords, setKeywords] = useState<RankingKeyword[]>([]);
  const [snapshotsMap, setSnapshotsMap] = useState<Record<string, Array<{ snapshotDate: string; position: number }>>>({});
  const [selectedKeywordId, setSelectedKeywordId] = useState<string>("");
  const [newKeyword, setNewKeyword] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [locationName, setLocationName] = useState("");
  const [loading, setLoading] = useState(true);

  const loadRankings = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/rankings");
      const data = await res.json();
      if (data.keywords && data.keywords.length > 0) {
        setKeywords(data.keywords);
        setSelectedKeywordId(data.keywords[0].id);
      }
      if (data.snapshots) {
        setSnapshotsMap(data.snapshots);
      }
      if (data.businessName) setBusinessName(data.businessName);
      if (data.location) setLocationName(data.location);
    } catch (err) {
      console.error("Failed to load rankings:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRankings();
  }, []);

  const selectedKeyword = keywords.find((k) => k.id === selectedKeywordId) || keywords[0];
  const snapshots = selectedKeyword ? snapshotsMap[selectedKeyword.id] ?? [] : [];

  const chartData = snapshots.map((s) => ({
    date: new Date(s.snapshotDate).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
    }),
    position: s.position,
  }));

  const handleAddKeyword = async () => {
    if (!newKeyword.trim()) return;
    try {
      const res = await fetch("/api/rankings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: newKeyword.trim() }),
      });
      const data = await res.json();
      if (data.keyword) {
        setKeywords((prev) => [...prev, data.keyword]);
        setSelectedKeywordId(data.keyword.id);
        setNewKeyword("");
        setShowAddForm(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const handleRefreshRankings = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/rankings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "refresh" }),
      });
      const data = await res.json();
      if (data.keywords) {
        setKeywords(data.keywords);
        setToastNotice(data.message || "Rankings updated successfully!");
        setTimeout(() => setToastNotice(null), 4000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleDeleteKeyword = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to stop tracking this keyword?")) return;
    try {
      await fetch(`/api/rankings?id=${id}`, { method: "DELETE" });
      setKeywords((prev) => prev.filter((k) => k.id !== id));
      if (selectedKeywordId === id) {
        const remaining = keywords.filter((k) => k.id !== id);
        if (remaining.length > 0) setSelectedKeywordId(remaining[0].id);
      }
      setToastNotice("Keyword removed from tracking.");
      setTimeout(() => setToastNotice(null), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const getTrend = (kw: RankingKeyword) => {
    if (!kw.currentPosition || !kw.previousPosition) return "stable";
    if (kw.currentPosition < kw.previousPosition) return "up";
    if (kw.currentPosition > kw.previousPosition) return "down";
    return "stable";
  };

  const getPositionColor = (pos: number | null) => {
    if (!pos) return "text-muted-foreground";
    if (pos <= 3) return "text-emerald-600";
    if (pos <= 7) return "text-blue-600";
    return "text-amber-600";
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 animate-fade-in text-foreground">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Local Ranking Tracking</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-blue-500/15 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/30">
              <Globe className="w-3 h-3" />
              Dynamic Local SEO
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Real search query positions for <strong className="text-foreground">{businessName || "your business"}</strong> {locationName ? `in ${locationName}` : ""}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleRefreshRankings}
            disabled={isRefreshing}
            className="h-8 text-xs gap-1.5"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")} />
            {isRefreshing ? "Checking..." : "Re-check Rankings"}
          </Button>
          <Button size="sm" onClick={() => setShowAddForm(!showAddForm)} className="h-8 text-xs gap-1.5">
            <PlusCircle className="h-3.5 w-3.5" />
            Add Target Keyword
          </Button>
        </div>
      </div>

      {toastNotice && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
          <span>{toastNotice}</span>
          <button onClick={() => setToastNotice(null)} className="font-bold opacity-70 hover:opacity-100">✕</button>
        </div>
      )}

      {/* Add keyword form */}
      {showAddForm && (
        <Card className="border-2 border-primary/20 bg-muted/20">
          <CardContent className="p-4">
            <div className="flex gap-2 flex-wrap">
              <div className="relative flex-1 min-w-[240px]">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  placeholder="e.g. Best healthcare clinic in Rajkot"
                  className="pl-9 h-9 text-xs"
                />
              </div>
              <Button size="sm" onClick={handleAddKeyword} className="h-9 text-xs">
                Track Keyword
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowAddForm(false)}
                className="h-9 text-xs"
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="text-center py-12">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto text-muted-foreground opacity-60" />
          <p className="text-xs text-muted-foreground mt-2">Loading search rankings...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Keyword list */}
          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">
              Tracked Keywords ({keywords.length})
            </h2>
            {keywords.map((kw) => {
              const trend = getTrend(kw);
              const isSelected = kw.id === selectedKeywordId;

              return (
                <div
                  key={kw.id}
                  onClick={() => setSelectedKeywordId(kw.id)}
                  className={cn(
                    "p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between text-xs",
                    isSelected
                      ? "border-primary bg-primary/5 shadow-xs"
                      : "border-border hover:border-primary/40 bg-card hover:bg-muted/40"
                  )}
                >
                  <div className="min-w-0 pr-2">
                    <p className="font-semibold text-foreground truncate">{kw.keyword}</p>
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3" />
                      {kw.location || locationName || "Local Pack"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={cn("text-base font-bold", getPositionColor(kw.currentPosition))}>
                      #{kw.currentPosition ?? "—"}
                    </span>
                    {trend === "up" && <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />}
                    {trend === "down" && <TrendingDown className="h-3.5 w-3.5 text-red-500" />}
                    {trend === "stable" && <Minus className="h-3.5 w-3.5 text-muted-foreground" />}
                    <button
                      onClick={(e) => handleDeleteKeyword(e, kw.id)}
                      title="Delete keyword"
                      className="p-1 rounded-md text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-colors ml-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Keyword detail / Chart */}
          <div className="lg:col-span-2 space-y-4">
            {selectedKeyword ? (
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <CardTitle className="text-base font-bold">{selectedKeyword.keyword}</CardTitle>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Location: {selectedKeyword.location || locationName || "Local Search"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-xs text-muted-foreground block">Current Rank</span>
                        <span className={cn("text-2xl font-black", getPositionColor(selectedKeyword.currentPosition))}>
                          #{selectedKeyword.currentPosition ?? "—"}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-muted-foreground block">Previous</span>
                        <span className="text-sm font-semibold text-muted-foreground">
                          #{selectedKeyword.previousPosition ?? "—"}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-64 w-full pt-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis reversed domain={[1, 10]} tick={{ fontSize: 11 }} />
                        <Tooltip
                          formatter={(value: any) => [`Rank #${value}`, "Position"]}
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            borderColor: "hsl(var(--border))",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="position"
                          stroke="hsl(var(--primary))"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
