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
  Check,
  ExternalLink,
} from "lucide-react";

interface ChecklistItem {
  key: string;
  label: string;
  score: number;
  maxScore: number;
  isComplete: boolean;
  value: string;
  fixLabel: string;
  fixHref: string;
  aiFixable: boolean;
}

export function ProfileScoreClient() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isFixingDesc, setIsFixingDesc] = useState(false);
  const [descNotice, setDescNotice] = useState<string | null>(null);

  const [data, setData] = useState<{
    total: number;
    businessName: string;
    breakdown: Record<string, { score: number; max: number }>;
    checklist: ChecklistItem[];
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
      businessInfo: { score: 35, max: 50 },
      reviews: { score: 25, max: 30 },
      mediaAndPosts: { score: 15, max: 20 },
    },
    checklist: [],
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
          breakdown: json.score.breakdown || {},
          checklist: json.score.checklist || [],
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

  const handleAIFixDescription = async () => {
    setIsFixingDesc(true);
    setDescNotice(null);
    try {
      const res = await fetch("/api/profile-score/ai-fix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setDescNotice("Google Business description written with Gemini and applied!");
        await loadScore();
      } else {
        setDescNotice(result.error || "Failed to fix description with AI.");
      }
    } catch (e: any) {
      setDescNotice(e?.message || "Failed to contact AI service.");
    } finally {
      setIsFixingDesc(false);
      setTimeout(() => setDescNotice(null), 5000);
    }
  };

  const scoreTotal = data.total;
  const scoreColor =
    scoreTotal >= 80 ? "text-emerald-600" : scoreTotal >= 60 ? "text-amber-600" : "text-red-600";

  return (
    <div className="p-3.5 sm:p-6 max-w-5xl mx-auto space-y-4 sm:space-y-6 animate-fade-in text-foreground">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">AI Profile Optimization Score</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-blue-500/15 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/30">
              <Globe className="w-3 h-3" />
              Live 10-Field Audit
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Calculated dynamically from real Google Business Profile fields for{" "}
            <strong className="text-foreground">{data.businessName}</strong>.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={loadScore}
          disabled={loading}
          className="text-xs h-8 gap-1.5 w-full sm:w-auto"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
          Re-Analyze
        </Button>
      </div>

      {descNotice && (
        <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl text-xs text-blue-700 dark:text-blue-300 flex items-center justify-between animate-fade-in">
          <span>{descNotice}</span>
          <button onClick={() => setDescNotice(null)} className="opacity-70 hover:opacity-100 font-bold ml-2">✕</button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto text-muted-foreground opacity-60" />
          <p className="text-xs text-muted-foreground mt-2">Analyzing 10 Google Business Profile fields...</p>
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
                  Profile Score: <span className={scoreColor}>{scoreTotal}/100</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {scoreTotal >= 80
                    ? "Well optimized profile — Maximum Local Pack visibility"
                    : scoreTotal >= 60
                    ? "Good foundation — Key local rankings fields can be improved"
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
                  {data.businessName}&apos;s profile optimization score is currently{" "}
                  <strong>{scoreTotal}/100</strong>. Google maps algorithms rank businesses higher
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
                      Audit completed across 10 real Google Business Profile ranking signals.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/20 text-xs">
                    <p className="font-semibold text-amber-900 dark:text-amber-300 flex items-center gap-1.5 mb-1">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                      Checklist Items
                    </p>
                    <p className="text-amber-950 dark:text-amber-100">
                      {data.checklist.filter((i) => !i.isComplete).length > 0
                        ? `${data.checklist.filter((i) => !i.isComplete).length} items require attention to reach 100/100.`
                        : "All 10 profile ranking signals are fully optimized!"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 10-Item Fix Checklist */}
          <Card className="border-border">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  10-Point Google Business Profile Fix Checklist
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Real Google ranking criteria scored out of 10 points each.
                </p>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-muted border border-border">
                {data.checklist.filter((c) => c.isComplete).length} / {data.checklist.length || 10} Complete
              </span>
            </CardHeader>
            <CardContent>
              <div className="space-y-2.5">
                {data.checklist.map((item) => (
                  <div
                    key={item.key}
                    className={cn(
                      "p-3.5 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-colors",
                      item.isComplete
                        ? "border-emerald-500/20 bg-emerald-500/5"
                        : "border-border bg-card hover:bg-muted/30"
                    )}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={cn(
                          "w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                          item.isComplete
                            ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                            : "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                        )}
                      >
                        {item.isComplete ? <Check className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-foreground">{item.label}</p>
                          <span
                            className={cn(
                              "text-[10px] font-semibold px-2 py-0.2 rounded-full border",
                              item.score >= 10
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                                : item.score > 0
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
                                : "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30"
                            )}
                          >
                            {item.score}/{item.maxScore} pts
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{item.value}</p>
                      </div>
                    </div>

                    <div className="shrink-0 w-full sm:w-auto flex items-center justify-end sm:justify-start gap-2 pt-1 sm:pt-0 border-t sm:border-0 border-border/40">
                      {item.aiFixable ? (
                        <Button
                          size="sm"
                          onClick={handleAIFixDescription}
                          disabled={isFixingDesc}
                          className="text-xs h-7 px-3 gap-1.5 bg-blue-600 hover:bg-blue-700 text-white shadow-xs w-full sm:w-auto"
                        >
                          <Sparkles className={`h-3 w-3 ${isFixingDesc ? "animate-spin" : ""}`} />
                          {isFixingDesc ? "Fixing with Gemini..." : item.fixLabel}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant={item.isComplete ? "ghost" : "outline"}
                          onClick={() => router.push(item.fixHref)}
                          className="text-xs h-7 px-3 gap-1 w-full sm:w-auto justify-center"
                        >
                          <span>{item.fixLabel}</span>
                          <ArrowRight className="h-3 w-3 ml-0.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Action Center Recommendations */}
          {data.recommendations.length > 0 && (
            <Card className="border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Recommended High-Impact Actions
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
                        onClick={() => {
                          if (rec.actionHref === "#ai-fix-description") {
                            handleAIFixDescription();
                          } else {
                            router.push(rec.actionHref);
                          }
                        }}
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
