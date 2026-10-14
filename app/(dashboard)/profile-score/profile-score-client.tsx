"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScoreGauge } from "@/components/score-gauge";
import { cn, getScoreBgColor, getScoreColor } from "@/lib/utils";
import {
  Sparkles,
  Info,
  ArrowRight,
  MessageSquare,
  Camera,
  FileText,
  Building2,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Globe,
} from "lucide-react";

const categoryLabels: Record<string, string> = {
  reviews: "Reviews & Ratings",
  reviewResponses: "Review Response Rate",
  photos: "Photos & Media",
  businessInfo: "Business Information Completeness",
  posts: "Google Posts Activity",
};

const categoryIcons: Record<string, React.ReactNode> = {
  reviews: <span className="text-base">⭐</span>,
  reviewResponses: <span className="text-base">💬</span>,
  photos: <span className="text-base">📸</span>,
  businessInfo: <span className="text-base">🏢</span>,
  posts: <span className="text-base">📝</span>,
};

export function ProfileScoreClient() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    total: number;
    businessName: string;
    breakdown: Record<string, { score: number; max: number }>;
    recommendations: Array<{
      id: string;
      category: string;
      title: string;
      description: string;
      impact: "HIGH" | "MEDIUM" | "LOW";
      actionLabel: string;
      actionHref: string;
    }>;
  }>({
    total: 75,
    businessName: "My Business",
    breakdown: {
      businessInfo: { score: 20, max: 25 },
      reviews: { score: 18, max: 25 },
      reviewResponses: { score: 15, max: 20 },
      photos: { score: 10, max: 15 },
      posts: { score: 12, max: 15 },
    },
    recommendations: [],
  });

  const loadScore = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/profile-score");
      const json = await res.json();
      if (json.score) {
        setData({
          total: json.score.total,
          businessName: json.score.businessName,
          breakdown: json.score.breakdown,
          recommendations: json.score.recommendations || [],
        });
      }
    } catch (err) {
      console.error("Failed to load profile score:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScore();
  }, []);

  const scoreTotal = data.total;
  const scoreColor =
    scoreTotal >= 80 ? "text-emerald-600" : scoreTotal >= 60 ? "text-amber-600" : "text-red-600";

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6 animate-fade-in text-foreground">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">AI Profile Optimization Score</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-blue-500/15 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/30">
              <Globe className="w-3 h-3" />
              Live Audit
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Calculated dynamically from live Google Business data for <strong className="text-foreground">{data.businessName}</strong>.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto text-muted-foreground opacity-60" />
          <p className="text-xs text-muted-foreground mt-2">Analyzing profile optimization...</p>
        </div>
      ) : (
        <>
          {/* Top Section: Score Gauge + AI Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Circular Gauge Card */}
            <Card className="lg:col-span-1 flex flex-col items-center justify-center p-6 text-center border-border/80 shadow-xs">
              <ScoreGauge score={scoreTotal} max={100} size={180} />
              <div className="mt-4">
                <p className="text-base font-bold">
                  Overall Score: <span className={scoreColor}>{scoreTotal}/100</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {scoreTotal >= 80
                    ? "Well optimized profile — High local visibility"
                    : scoreTotal >= 60
                    ? "Good foundation — Key growth opportunities detected"
                    : "Action required to improve Google Search ranking"}
                </p>
              </div>
            </Card>

            {/* AI Analysis Diagnosis Card */}
            <Card className="lg:col-span-2 flex flex-col justify-between border-blue-500/30 bg-blue-500/10 shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Live Optimization Diagnosis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-foreground/90 leading-relaxed font-normal bg-card p-4 rounded-xl border border-border">
                  {data.businessName}&apos;s Google Business Profile score is currently at{" "}
                  <strong>{scoreTotal}/100</strong>. Google algorithms rank verified local businesses higher
                  when profiles maintain 100% complete business details, prompt review response rates, high-resolution photos,
                  and frequent Google updates.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/20 text-xs">
                    <p className="font-semibold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5 mb-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      Status
                    </p>
                    <p className="text-emerald-950 dark:text-emerald-100">
                      Google OAuth synchronization active for {data.businessName}.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/20 text-xs">
                    <p className="font-semibold text-amber-900 dark:text-amber-300 flex items-center gap-1.5 mb-1">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                      Optimization Action
                    </p>
                    <p className="text-amber-950 dark:text-amber-100">
                      {data.recommendations.length > 0
                        ? `${data.recommendations.length} action items detected to boost local ranking.`
                        : "Profile is performing optimally on Google."}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Score Breakdown Bars */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Category Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {Object.entries(data.breakdown).map(([key, { score: s, max }]) => {
                const pct = Math.round((s / max) * 100);
                const bgColor = getScoreBgColor(s, max);
                const textColor = getScoreColor(s, max);

                return (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {categoryIcons[key]}
                        <span className="text-sm font-medium text-foreground">
                          {categoryLabels[key] || key}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cn("text-sm font-bold", textColor)}>
                          {s} / {max}
                        </span>
                        <span className="text-xs text-muted-foreground">({pct}%)</span>
                      </div>
                    </div>
                    <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn("h-full rounded-full transition-all duration-700", bgColor)}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Improve Score Action Center */}
          {data.recommendations.length > 0 && (
            <Card className="border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Recommended Optimization Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {data.recommendations.map((rec) => (
                    <div
                      key={rec.id}
                      className={cn(
                        "p-4 rounded-xl border flex flex-col justify-between space-y-3",
                        rec.impact === "HIGH"
                          ? "border-red-500/30 bg-red-500/10"
                          : "border-amber-500/30 bg-amber-500/10"
                      )}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "text-xs font-bold px-2 py-0.5 rounded-md uppercase",
                              rec.impact === "HIGH"
                                ? "text-red-700 dark:text-red-400 bg-red-500/15"
                                : "text-amber-700 dark:text-amber-400 bg-amber-500/15"
                            )}
                          >
                            Priority: {rec.impact}
                          </span>
                          <span className="text-xs font-semibold text-foreground">{rec.title}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{rec.description}</p>
                      </div>
                      <Button
                        size="sm"
                        className={cn(
                          "w-full text-xs h-8 text-white",
                          rec.impact === "HIGH"
                            ? "bg-red-600 hover:bg-red-700"
                            : "bg-amber-600 hover:bg-amber-700"
                        )}
                        onClick={() => router.push(rec.actionHref)}
                      >
                        {rec.actionLabel}
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
