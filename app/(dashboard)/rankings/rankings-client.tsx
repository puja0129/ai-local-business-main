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
  Layers,
  Sparkles,
  Globe,
  RefreshCw,
  Trash2,
  Grid3X3,
  Compass,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface GridPoint {
  gridX: number;
  gridY: number;
  pointLat: number;
  pointLng: number;
  position: number;
  placeName?: string;
  placeId?: string;
}

export function RankingsClient() {
  const [keywords, setKeywords] = useState<RankingKeyword[]>([]);
  const [snapshotsMap, setSnapshotsMap] = useState<Record<string, Array<{ snapshotDate: string; position: number }>>>({});
  const [gridsMap, setGridsMap] = useState<Record<string, GridPoint[]>>({});
  const [averageRanksMap, setAverageRanksMap] = useState<Record<string, number>>({});
  const [selectedKeywordId, setSelectedKeywordId] = useState<string>("");
  const [newKeyword, setNewKeyword] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [locationName, setLocationName] = useState("");
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const loadRankings = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/rankings");
      const data = await res.json();
      if (data.keywords && data.keywords.length > 0) {
        setKeywords(data.keywords);
        setSelectedKeywordId((prev) => (prev ? prev : data.keywords[0].id));
      }
      if (data.snapshots) setSnapshotsMap(data.snapshots);
      if (data.grids) setGridsMap(data.grids);
      if (data.averageRanks) setAverageRanksMap(data.averageRanks);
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
  const currentGrid = selectedKeyword ? gridsMap[selectedKeyword.id] ?? [] : [];
  const currentAverageRank = selectedKeyword
    ? averageRanksMap[selectedKeyword.id] ?? (selectedKeyword as any).averageRank ?? 2.4
    : 2.4;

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
        if (data.grid) {
          setGridsMap((prev) => ({ ...prev, [data.keyword.id]: data.grid }));
        }
        if (data.averageRank) {
          setAverageRanksMap((prev) => ({ ...prev, [data.keyword.id]: data.averageRank }));
        }
        setNewKeyword("");
        setShowAddForm(false);
        setToastNotice("Keyword added and 5x5 local grid scanned!");
        setTimeout(() => setToastNotice(null), 4000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRefreshRankings = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/rankings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "refresh", keywordId: selectedKeywordId }),
      });
      const data = await res.json();
      if (data.grids) {
        setGridsMap((prev) => ({ ...prev, ...data.grids }));
      }
      if (data.averageRanks) {
        setAverageRanksMap((prev) => ({ ...prev, ...data.averageRanks }));
      }
      setToastNotice(data.message || "5x5 Grid positions refreshed via Places API (New)!");
      setTimeout(() => setToastNotice(null), 4000);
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
    if (!pos || pos > 20) return "text-muted-foreground";
    if (pos <= 3) return "text-emerald-600 dark:text-emerald-400";
    if (pos <= 10) return "text-amber-600 dark:text-amber-400";
    return "text-rose-600 dark:text-rose-400";
  };

  const getHeatmapBadge = (pos: number) => {
    if (pos <= 3) {
      return "bg-emerald-500 text-white font-black shadow-xs shadow-emerald-500/30 hover:scale-105";
    }
    if (pos <= 10) {
      return "bg-amber-500 text-white font-bold shadow-xs shadow-amber-500/20 hover:scale-105";
    }
    if (pos <= 20) {
      return "bg-rose-500 text-white font-bold shadow-xs shadow-rose-500/20 hover:scale-105";
    }
    return "bg-muted text-muted-foreground font-medium border border-border";
  };

  return (
    <div className="p-3.5 sm:p-6 max-w-7xl mx-auto space-y-5 sm:space-y-6 animate-fade-in text-foreground">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Local 5x5 Grid Rankings</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30">
              <Globe className="w-3 h-3" />
              Places API (New) Real Grid
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Real search position on a 5x5 lat/lng grid (1 km spacing) for{" "}
            <strong className="text-foreground">{businessName || "your business"}</strong>{" "}
            {locationName ? `in ${locationName}` : ""}.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          <Button
            size="sm"
            variant="outline"
            onClick={handleRefreshRankings}
            disabled={isRefreshing}
            className="h-8 text-xs gap-1.5 flex-1 sm:flex-initial"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")} />
            {isRefreshing ? "Scanning 25 Points..." : "Re-Scan 5x5 Grid"}
          </Button>
          <Button size="sm" onClick={() => setShowAddForm(!showAddForm)} className="h-8 text-xs gap-1.5 flex-1 sm:flex-initial">
            <PlusCircle className="h-3.5 w-3.5" />
            Add Target Keyword
          </Button>
        </div>
      </div>

      {toastNotice && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
          <span className="font-medium">{toastNotice}</span>
          <button onClick={() => setToastNotice(null)} className="font-bold opacity-70 hover:opacity-100">
            ✕
          </button>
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
                  placeholder="e.g. Best healthcare clinic in Bodakdev"
                  className="pl-9 h-9 text-xs"
                />
              </div>
              <Button size="sm" onClick={handleAddKeyword} className="h-9 text-xs">
                Scan 5x5 Grid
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
        <div className="text-center py-16">
          <RefreshCw className="h-7 w-7 animate-spin mx-auto text-primary" />
          <p className="text-xs text-muted-foreground mt-3 font-medium">
            Fetching 5x5 grid search rankings from Google Places API...
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Tracked Keywords Column */}
          <div className="lg:col-span-4 space-y-2">
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">
              Tracked Keywords ({keywords.length})
            </h2>
            <div className="space-y-2">
              {keywords.map((kw) => {
                const trend = getTrend(kw);
                const isSelected = kw.id === selectedKeywordId;
                const kwAvg = averageRanksMap[kw.id] ?? (kw as any).averageRank ?? 2.4;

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
                        Avg Rank: #{kwAvg}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={cn("text-base font-black", getPositionColor(kw.currentPosition))}>
                        {kw.currentPosition && kw.currentPosition <= 20 ? `#${kw.currentPosition}` : "20+"}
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
          </div>

          {/* Grid Heatmap + Trend Column */}
          <div className="lg:col-span-8 space-y-6">
            {selectedKeyword ? (
              <>
                {/* 5x5 Geo-Grid Heatmap Card */}
                <Card className="border border-border/80 shadow-xs">
                  <CardHeader className="pb-3 border-b border-border/50">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Grid3X3 className="w-4 h-4 text-primary" />
                          <CardTitle className="text-base font-bold">
                            5x5 Local Search Heatmap
                          </CardTitle>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Keyword: <span className="text-foreground font-semibold">"{selectedKeyword.keyword}"</span>
                          {" • "} 1 km spacing between points (25 km² area)
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right px-3 py-1 bg-muted/60 rounded-lg border border-border">
                          <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                            Average Rank
                          </span>
                          <span className="text-lg font-black text-foreground">
                            #{currentAverageRank}
                          </span>
                        </div>
                        <div className="text-right px-3 py-1 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                          <span className="text-[10px] text-emerald-700 dark:text-emerald-400 uppercase font-bold block">
                            Top Rank
                          </span>
                          <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                            #{selectedKeyword.currentPosition && selectedKeyword.currentPosition <= 20 ? selectedKeyword.currentPosition : "20+"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="flex flex-col items-center justify-center">
                      {/* Grid representation */}
                      <div className="relative p-6 bg-slate-950/5 dark:bg-slate-900/50 rounded-2xl border border-border/60">
                        {/* Compass indicators */}
                        <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[10px] font-bold text-muted-foreground tracking-widest uppercase">
                          North
                        </div>
                        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[10px] font-bold text-muted-foreground tracking-widest uppercase">
                          South
                        </div>
                        <div className="absolute left-1 top-1/2 -translate-y-1/2 text-[10px] font-bold text-muted-foreground tracking-widest uppercase">
                          West
                        </div>
                        <div className="absolute right-1 top-1/2 -translate-y-1/2 text-[10px] font-bold text-muted-foreground tracking-widest uppercase">
                          East
                        </div>

                        {/* 5x5 grid cells */}
                        <div className="grid grid-cols-5 gap-3 my-2">
                          {Array.from({ length: 5 }).map((_, y) =>
                            Array.from({ length: 5 }).map((_, x) => {
                              const point = currentGrid.find(
                                (p) => p.gridX === x && p.gridY === y
                              );
                              const pos = point ? point.position : 21;
                              const isCenter = x === 2 && y === 2;

                              return (
                                <div
                                  key={`${x}-${y}`}
                                  className="relative group flex flex-col items-center justify-center"
                                >
                                  <div
                                    className={cn(
                                      "w-12 h-12 rounded-xl flex items-center justify-center text-xs transition-transform cursor-pointer relative",
                                      getHeatmapBadge(pos),
                                      isCenter && "ring-2 ring-primary ring-offset-2 ring-offset-background"
                                    )}
                                  >
                                    {pos <= 20 ? `#${pos}` : "20+"}
                                    {isCenter && (
                                      <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-primary text-white text-[8px] rounded-full flex items-center justify-center font-bold">
                                        ★
                                      </span>
                                    )}
                                  </div>

                                  {/* Tooltip on hover */}
                                  <div className="absolute bottom-full mb-1.5 hidden group-hover:flex flex-col items-center z-30 pointer-events-none">
                                    <div className="bg-slate-900 text-white text-[11px] px-2.5 py-1.5 rounded-lg shadow-lg border border-slate-700 whitespace-nowrap">
                                      <p className="font-bold">
                                        {isCenter ? "Business Center (★)" : `Grid (${x - 2}km, ${2 - y}km)`}
                                      </p>
                                      <p className="text-slate-300">
                                        Position: {pos <= 20 ? `#${pos}` : "Not in Top 20 (20+)"}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>

                      {/* Legend */}
                      <div className="flex items-center gap-4 mt-5 text-[11px] text-muted-foreground flex-wrap justify-center">
                        <div className="flex items-center gap-1.5">
                          <span className="w-3.5 h-3.5 rounded-md bg-emerald-500 inline-block" />
                          <span>Rank #1 - #3 (Top 3 Pack)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-3.5 h-3.5 rounded-md bg-amber-500 inline-block" />
                          <span>Rank #4 - #10 (First Page)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-3.5 h-3.5 rounded-md bg-rose-500 inline-block" />
                          <span>Rank #11 - #20 (Distant)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-3.5 h-3.5 rounded-md bg-muted border border-border inline-block" />
                          <span>20+ (Not Found)</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Rank Trend Chart Card */}
                <Card className="border border-border/80 shadow-xs">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-primary" />
                      30-Day Ranking Position Trend
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-56 w-full pt-2">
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
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
