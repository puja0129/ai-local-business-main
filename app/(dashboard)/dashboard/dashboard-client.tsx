"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Star,
  MessageSquare,
  TrendingUp,
  Award,
  ArrowRight,
  Sparkles,
  AlertCircle,
  Camera,
  Users,
  Zap,
  ShieldAlert,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DEMO_DASHBOARD_KPIS,
  DEMO_AI_RECOMMENDATIONS,
  DEMO_BUSINESS,
  DEMO_REVIEWS,
} from "@/lib/demo-data";
import { getHourGreeting } from "@/lib/utils";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// Generate simple chart data for recent review activity
const reviewChartData = [
  { week: "7 wks ago", reviews: 3 },
  { week: "6 wks ago", reviews: 5 },
  { week: "5 wks ago", reviews: 4 },
  { week: "4 wks ago", reviews: 7 },
  { week: "3 wks ago", reviews: 6 },
  { week: "2 wks ago", reviews: 9 },
  { week: "Last week", reviews: 8 },
  { week: "This week", reviews: 11 },
];

const recIcons: Record<string, React.ReactNode> = {
  "rec-001": <MessageSquare className="h-4 w-4 text-amber-500" />,
  "rec-002": <TrendingUp className="h-4 w-4 text-blue-500" />,
  "rec-003": <Camera className="h-4 w-4 text-purple-500" />,
  "rec-004": <Users className="h-4 w-4 text-rose-500" />,
};

export function DashboardClient() {
  const router = useRouter();
  const greeting = getHourGreeting();
  const [user, setUser] = useState<{ name?: string | null; email?: string | null } | null>(null);
  const [business, setBusiness] = useState<{ name: string; rating: number; reviewCount: number } | null>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/business").then((r) => r.json()),
      fetch("/api/reviews").then((r) => r.json()),
    ])
      .then(([authData, bizData, revData]) => {
        if (authData.user) setUser(authData.user);
        if (bizData.business) setBusiness(bizData.business);
        if (revData.reviews) setReviews(revData.reviews);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const totalReviewsCount = reviews.length > 0 ? reviews.length : (business?.reviewCount || 0);
  const unansweredReviewsCount = reviews.filter((r) => !r.isReplied).length;
  const avgRating = reviews.length > 0
    ? (reviews.reduce((acc, r) => acc + (r.rating || 0), 0) / reviews.length).toFixed(1)
    : (business?.rating ? business.rating.toFixed(1) : "0.0");

  const kpiCards = [
    {
      label: "Google Rating",
      value: `${avgRating} ★`,
      sub: totalReviewsCount > 0 ? `Based on ${totalReviewsCount} live reviews` : "Sync live reviews from Google",
      icon: <Star className="h-5 w-5 text-amber-500" />,
      color: "text-amber-600",
    },
    {
      label: "Total Reviews",
      value: totalReviewsCount.toLocaleString(),
      sub: totalReviewsCount > 0 ? "Synced from Google" : "No reviews yet",
      icon: <MessageSquare className="h-5 w-5 text-blue-500" />,
      color: "text-blue-600",
    },
    {
      label: "Unanswered Reviews",
      value: unansweredReviewsCount,
      sub: unansweredReviewsCount > 0 ? "Needs your attention" : "All caught up",
      icon: <AlertCircle className="h-5 w-5 text-red-500" />,
      color: "text-red-600",
      urgent: unansweredReviewsCount > 0,
    },
    {
      label: "Profile Optimization",
      value: totalReviewsCount > 0 ? "Active" : "Ready",
      sub: "Google Business Connected",
      icon: <Award className="h-5 w-5 text-emerald-500" />,
      color: "text-emerald-600",
    },
  ];

  const recentReviews = reviews.filter((r) => !r.isReplied).slice(0, 3);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {greeting}, {user?.name || DEMO_BUSINESS.name} 👋
          </h1>
          <p className="text-muted-foreground mt-0.5 text-sm">
            {user?.email ? (
              <span className="font-mono text-xs text-primary font-medium">
                Connected: {user.email}
              </span>
            ) : (
              "Here's your Google Business Profile performance overview."
            )}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <Card
            key={card.label}
            className={card.urgent ? "border-red-500/30 bg-red-500/10" : ""}
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-muted">{card.icon}</div>
                {card.urgent && (
                  <span className="text-xs text-red-700 dark:text-red-400 font-medium bg-red-500/15 px-2 py-0.5 rounded-full">
                    Urgent
                  </span>
                )}
              </div>
              <div className={`text-2xl font-bold ${card.color}`}>
                {card.value}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {card.label}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {card.sub}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Auto-Pilot & GBP Automation Status Banner */}
      <Card className="border-2 border-primary/20 bg-gradient-to-r from-blue-50/50 via-emerald-50/30 to-amber-50/20 dark:from-blue-950/20 dark:via-emerald-950/15 dark:to-amber-950/10">
        <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-primary text-white flex items-center justify-center font-bold text-lg shadow-2xs flex-shrink-0">
              ⚡
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-foreground">Google Business Profile Auto-Pilot Engine</h3>
                <Badge variant="success" className="text-[10px]">4 Rules Active</Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                5-Star review auto-replies, negative review AI safety shield, and scheduled weekly posting are active.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto flex-shrink-0">
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs bg-card"
              onClick={() => router.push("/automations")}
            >
              <Zap className="h-3.5 w-3.5 mr-1.5 text-amber-500" />
              Manage Automations
            </Button>
            <Button
              size="sm"
              className="h-8 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-2xs"
              onClick={() => router.push("/automations")}
            >
              Approval Queue (2)
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Review activity chart */}
        <Card className="xl:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Review Activity</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={reviewChartData}>
                <defs>
                  <linearGradient id="reviewGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: 12,
                    color: "hsl(var(--foreground))",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="reviews"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fill="url(#reviewGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* AI Recommendations */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-blue-500" />
              <CardTitle className="text-base">AI Recommendations</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {DEMO_AI_RECOMMENDATIONS.map((rec) => (
              <div
                key={rec.id}
                className="p-3 rounded-lg bg-muted/50 border border-border space-y-2"
              >
                <div className="flex items-start gap-2">
                  {recIcons[rec.id]}
                  <p className="text-xs text-muted-foreground leading-relaxed flex-1">
                    {rec.message}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full h-7 text-xs"
                  onClick={() => router.push(rec.actionHref)}
                >
                  {rec.actionLabel}
                  <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recent Unanswered Reviews */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">
              Recent Unanswered Reviews
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/reviews?filter=unanswered")}
            >
              View all {unansweredReviewsCount}
              <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {recentReviews.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm font-medium">No unanswered reviews.</p>
              <p className="text-xs text-muted-foreground/80 mt-1">
                Reviews will appear here once retrieved from your Google Business Profile.
              </p>
            </div>
          ) : (
            recentReviews.map((review) => (
              <div
                key={review.id}
                className="flex items-start gap-3 p-3 rounded-lg border border-border hover:bg-muted/30 transition-colors cursor-pointer"
                onClick={() => router.push(`/reviews`)}
              >
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-primary">
                    {review.reviewerName?.[0] || "U"}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium">
                      {review.reviewerName}
                    </span>
                    <span className="text-amber-500 text-xs">
                      {"★".repeat(review.rating || 5)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {review.comment}
                  </p>
                </div>
                <Button
                  size="sm"
                  className="flex-shrink-0 h-7 text-xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push("/reviews");
                  }}
                >
                  <Sparkles className="h-3 w-3 mr-1" />
                  AI Reply
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
