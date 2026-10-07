"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DEMO_KEYWORDS, DEMO_RANKING_SNAPSHOTS } from "@/lib/demo-data";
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
} from "lucide-react";
import { cn } from "@/lib/utils";

export function RankingsClient() {
  const [keywords, setKeywords] = useState<RankingKeyword[]>(DEMO_KEYWORDS);
  const [selectedKeywordId, setSelectedKeywordId] = useState<string>(DEMO_KEYWORDS[0].id);
  const [newKeyword, setNewKeyword] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  const selectedKeyword = keywords.find((k) => k.id === selectedKeywordId) || keywords[0];
  const snapshots = selectedKeyword ? DEMO_RANKING_SNAPSHOTS[selectedKeyword.id] ?? [] : [];

  const chartData = snapshots.map((s) => ({
    date: new Date(s.snapshotDate).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
    }),
    position: s.position,
  }));

  const handleAddKeyword = () => {
    if (!newKeyword.trim()) return;
    const pos = Math.floor(Math.random() * 8) + 2;
    const kw: RankingKeyword = {
      id: `kw-custom-${Date.now()}`,
      businessId: "demo-business-001",
      keyword: newKeyword.trim(),
      currentPosition: pos,
      previousPosition: pos + Math.floor(Math.random() * 4) + 1,
      isDemo: true,
      createdAt: new Date().toISOString(),
    };
    setKeywords((prev) => [...prev, kw]);
    setSelectedKeywordId(kw.id);
    setNewKeyword("");
    setShowAddForm(false);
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
    <div className="p-6 max-w-6xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Local Ranking Tracking</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Monitor search positions across Google Maps and local search queries in your area.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="demo">Demo Ranking Data</Badge>
          <Button size="sm" onClick={() => setShowAddForm(!showAddForm)} className="h-8 text-xs">
            <PlusCircle className="h-3.5 w-3.5 mr-1.5" />
            Add Keyword
          </Button>
        </div>
      </div>

      {/* Provider Abstraction & Transparency Notice */}
      <div className="flex items-start gap-3 p-3.5 rounded-xl bg-blue-50/80 border border-blue-200">
        <Info className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-blue-900 leading-relaxed space-y-1">
          <p>
            <strong>Local Ranking Provider: DemoRankingProvider</strong> — Google Business Profile API does not expose universal Google Maps ranking coordinates.
          </p>
          <p className="text-blue-700">
            Our architecture uses a pluggable <code>RankingProvider</code> interface ready to connect directly to commercial rank tracking engines (BrightLocal, DataForSEO, SEMrush) in production.
          </p>
        </div>
      </div>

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
                  onKeyDown={(e) => e.key === "Enter" && handleAddKeyword()}
                  placeholder='e.g. "bridal makeup London"'
                  className="pl-9 h-9 text-xs bg-background"
                />
              </div>
              <Button onClick={handleAddKeyword} className="h-9 text-xs bg-primary text-primary-foreground font-semibold">
                Track Keyword
              </Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)} className="h-9 text-xs">
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Keywords list */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Layers className="h-4 w-4 text-primary" />
              Tracked Local Keywords ({keywords.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {keywords.map((kw) => {
                const trend = getTrend(kw);
                const isSelected = selectedKeywordId === kw.id;
                return (
                  <button
                    key={kw.id}
                    onClick={() => setSelectedKeywordId(kw.id)}
                    className={cn(
                      "w-full text-left px-4 py-3.5 transition-colors hover:bg-muted/40 flex items-center justify-between",
                      isSelected && "bg-primary/5 border-l-4 border-primary"
                    )}
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <p className={cn("text-xs font-semibold truncate", isSelected ? "text-primary" : "text-foreground")}>
                        {kw.keyword}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Previous: #{kw.previousPosition ?? "—"}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={cn("text-lg font-extrabold", getPositionColor(kw.currentPosition))}>
                        #{kw.currentPosition ?? "—"}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {trend === "up" ? (
                          <div className="flex items-center text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 px-1.5 py-0.5 rounded">
                            <TrendingUp className="h-3 w-3 mr-0.5" />
                            +{kw.previousPosition! - kw.currentPosition!}
                          </div>
                        ) : trend === "down" ? (
                          <div className="flex items-center text-[11px] font-bold text-red-600 dark:text-red-400 bg-red-500/15 px-1.5 py-0.5 rounded">
                            <TrendingDown className="h-3 w-3 mr-0.5" />
                            -{kw.currentPosition! - kw.previousPosition!}
                          </div>
                        ) : (
                          <div className="flex items-center text-[11px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                            <Minus className="h-3 w-3" />
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Historical Chart & Keyword Summary */}
        <Card className="lg:col-span-2 flex flex-col justify-between">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <CardTitle className="text-base font-semibold">
                  &ldquo;{selectedKeyword.keyword}&rdquo;
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  8-Week Historical Local Search Rank Progression
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <span className="text-xs text-muted-foreground block">Current Rank</span>
                  <span className={cn("text-xl font-black", getPositionColor(selectedKeyword.currentPosition))}>
                    #{selectedKeyword.currentPosition}
                  </span>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-64 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                  {/* Note: Lower position number is higher rank in SEO (1 is best) */}
                  <YAxis
                    reversed
                    domain={[1, 15]}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    tickFormatter={(val) => `#${val}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "hsl(var(--foreground))",
                    }}
                    formatter={(value: any) => [`Rank #${value}`, "Position"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="position"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={{ fill: "#3b82f6", r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="p-3.5 rounded-xl bg-muted/40 border border-border flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>
                  Position has improved from <strong>#{selectedKeyword.previousPosition}</strong> to <strong>#{selectedKeyword.currentPosition}</strong> over recent weeks.
                </span>
              </div>
              <Badge variant="outline" className="text-[10px]">
                Weekly Tracking
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
