"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScoreGauge } from "@/components/score-gauge";
import { DEMO_PROFILE_SCORE } from "@/lib/demo-data";
import { cn, getScoreBgColor, getScoreColor } from "@/lib/utils";
import {
  Sparkles,
  Info,
  ArrowRight,
  MessageSquare,
  Camera,
  FileText,
  Building2,
  Scissors,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

const categoryLabels: Record<string, string> = {
  reviews: "Reviews & Ratings",
  reviewResponses: "Review Response Rate",
  photos: "Photos & Media",
  businessInfo: "Business Information",
  services: "Services Listed",
  posts: "Google Posts Activity",
  activity: "Recent Profile Activity",
};

const categoryIcons: Record<string, React.ReactNode> = {
  reviews: <span className="text-base">⭐</span>,
  reviewResponses: <span className="text-base">💬</span>,
  photos: <span className="text-base">📸</span>,
  businessInfo: <span className="text-base">🏢</span>,
  services: <span className="text-base">✂️</span>,
  posts: <span className="text-base">📝</span>,
  activity: <span className="text-base">📈</span>,
};

export function ProfileScoreClient() {
  const router = useRouter();
  const score = DEMO_PROFILE_SCORE;
  const breakdown = score.breakdown;

  const scoreColor =
    score.total >= 80 ? "text-emerald-600" : score.total >= 60 ? "text-amber-600" : "text-red-600";

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Local Business Profile Score</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Proprietary optimization benchmark calculated from your live business data.
          </p>
        </div>
        <Badge variant="demo">Demo Business Data</Badge>
      </div>

      {/* Official Score Disclaimer */}
      <div className="flex items-start gap-3 p-3.5 rounded-xl bg-blue-50/80 border border-blue-200">
        <Info className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-blue-900 leading-relaxed">
          <strong>AI Local Business Optimization Score:</strong> This is our internal proprietary health score based on profile completeness, review responsiveness, and posting consistency.{" "}
          <em>This is not an official Google Maps rating or score.</em>
        </p>
      </div>

      {/* Top Section: Score Gauge + AI Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Circular Gauge Card */}
        <Card className="lg:col-span-1 flex flex-col items-center justify-center p-6 text-center border-border/80 shadow-sm">
          <ScoreGauge score={score.total} max={score.maxTotal} size={180} />
          <div className="mt-4">
            <p className="text-base font-bold">Overall Score: <span className={scoreColor}>{score.total}/100</span></p>
            <p className="text-xs text-muted-foreground mt-1">
              {score.total >= 80
                ? "Strong Profile — In top 15% of local competitors"
                : score.total >= 60
                ? "Good foundation — High ROI optimization opportunities available"
                : "Profile requires urgent updates"}
            </p>
          </div>
        </Card>

        {/* AI Analysis Diagnosis Card */}
        <Card className="lg:col-span-2 flex flex-col justify-between border-blue-500/30 bg-blue-500/10 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              AI Profile Diagnosis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-foreground/90 leading-relaxed font-normal bg-card p-4 rounded-xl border border-border">
              {score.aiAnalysis}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/20 text-xs">
                <p className="font-semibold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5 mb-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Strongest Area
                </p>
                <p className="text-emerald-950 dark:text-emerald-100">
                  Reviews ({breakdown.reviews.score}/20) & Business Info ({breakdown.businessInfo.score}/20) are near perfect.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/20 text-xs">
                <p className="font-semibold text-amber-900 dark:text-amber-300 flex items-center gap-1.5 mb-1">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  Primary Bottleneck
                </p>
                <p className="text-amber-950 dark:text-amber-100">
                  Google Posts ({breakdown.posts.score}/15) & Unanswered Reviews ({breakdown.reviewResponses.score}/10).
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Score Breakdown Bars */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Detailed Category Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {Object.entries(breakdown).map(([key, { score: s, max }]) => {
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
      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Improve Your Score — Recommended Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Action 1 */}
            <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-red-700 dark:text-red-400 bg-red-500/15 px-2 py-0.5 rounded-md uppercase">
                    Priority: HIGH
                  </span>
                  <span className="text-xs font-semibold text-foreground">17 Unanswered Reviews</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Each AI reply boosts your response rate score (+2 pts) and increases customer retention signals.
                </p>
              </div>
              <Button
                size="sm"
                className="w-full text-xs h-8 bg-red-600 hover:bg-red-700 text-white"
                onClick={() => router.push("/reviews?filter=unanswered")}
              >
                <MessageSquare className="h-3.5 w-3.5 mr-1.5" />
                Generate AI Replies
              </Button>
            </div>

            {/* Action 2 */}
            <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded-md uppercase">
                    Priority: MEDIUM
                  </span>
                  <span className="text-xs font-semibold text-foreground">No Posts in Last 14 Days</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Publishing an update or promotional discount elevates your Post Activity score from 7/15 to 15/15.
                </p>
              </div>
              <Button
                size="sm"
                className="w-full text-xs h-8 bg-amber-600 hover:bg-amber-700 text-white"
                onClick={() => router.push("/posts")}
              >
                <FileText className="h-3.5 w-3.5 mr-1.5" />
                Create AI Post
              </Button>
            </div>

            {/* Action 3 */}
            <div className="p-4 rounded-xl border border-border bg-card flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-md uppercase">
                    Priority: LOW
                  </span>
                  <span className="text-xs font-semibold text-foreground">Upload Fresh Photos</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Add 5+ fresh salon or transformation photos to maximize your visual completeness.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="w-full text-xs h-8"
                onClick={() => router.push("/media")}
              >
                <Camera className="h-3.5 w-3.5 mr-1.5" />
                Upload Photos
              </Button>
            </div>

            {/* Action 4 */}
            <div className="p-4 rounded-xl border border-border bg-card flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-md uppercase">
                    Priority: LOW
                  </span>
                  <span className="text-xs font-semibold text-foreground">Complete Business Attributes</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Verify business hours, phone number, and accessibility amenities.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="w-full text-xs h-8"
                onClick={() => router.push("/settings")}
              >
                <Building2 className="h-3.5 w-3.5 mr-1.5" />
                View Business Info
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
