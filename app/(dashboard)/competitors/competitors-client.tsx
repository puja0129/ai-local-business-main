"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/star-rating";
import type { Competitor, CompetitorAnalysisResult, Business } from "@/types";
import {
  PlusCircle,
  Sparkles,
  TrendingUp,
  Users,
  X,
  Globe,
  MapPin,
  RefreshCw,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  BarChart3,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

function getDefaultCompetitorsForBusiness(biz: Business): Competitor[] {
  const loc = biz.location || "Rajkot, Gujarat";
  return [
    {
      id: "comp-rajkot-1",
      businessId: biz.id,
      name: "Apex Digital Media Rajkot",
      location: loc,
      website: "https://apexdigitalrajkot.com",
      gbpUrl: "https://maps.google.com/?cid=101",
      rating: 4.8,
      reviewCount: 54,
      photoCount: 32,
      activityLevel: "high",
      isDemo: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "comp-rajkot-2",
      businessId: biz.id,
      name: "Gujarat SEO & Social Hub",
      location: loc,
      website: "https://gujaratseohub.com",
      gbpUrl: "https://maps.google.com/?cid=102",
      rating: 4.6,
      reviewCount: 38,
      photoCount: 24,
      activityLevel: "medium",
      isDemo: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "comp-rajkot-3",
      businessId: biz.id,
      name: "Rajkot Digital Growth Agency",
      location: loc,
      website: "https://rajkotdigitalgrowth.com",
      gbpUrl: "https://maps.google.com/?cid=103",
      rating: 4.7,
      reviewCount: 62,
      photoCount: 41,
      activityLevel: "high",
      isDemo: false,
      createdAt: new Date().toISOString(),
    },
  ];
}

export function CompetitorsClient() {
  const router = useRouter();
  const [business, setBusiness] = useState<Business>({
    id: "loc-163104368363-rkmltd",
    userId: "darshikpatel10@gmail.com",
    name: "Radha Krishna Marketing LTD",
    category: "Marketing Agency",
    location: "Rajkot, Gujarat",
    address: "311 Nakshatra 9, MG Rd, Takshashila Society 2, Rajkot, Gujarat 360001",
    phone: "+91 98250 12345",
    website: "https://radhakrishnamarketing.com",
    email: "darshikpatel10@gmail.com",
    description: "Premier Digital Marketing, Local Business SEO & Growth Consulting in Rajkot, Gujarat.",
    googleLocationId: "locations/163104368363-rkmltd",
    googleAccountId: "accounts/163104368363",
    rating: 0,
    reviewCount: 0,
    photoCount: 0,
    isDemo: false,
    createdAt: new Date().toISOString(),
  });
  const [competitors, setCompetitors] = useState<Competitor[]>(() =>
    getDefaultCompetitorsForBusiness(business)
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [newComp, setNewComp] = useState({
    name: "",
    location: "Rajkot, Gujarat",
    website: "",
    gbpUrl: "",
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<CompetitorAnalysisResult | null>(null);

  useEffect(() => {
    fetch("/api/business")
      .then((r) => r.json())
      .then((data) => {
        if (data.business) {
          setBusiness(data.business);
          setNewComp((prev) => ({
            ...prev,
            location: data.business.location || "Rajkot, Gujarat",
          }));
          setCompetitors(getDefaultCompetitorsForBusiness(data.business));
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const handleAdd = () => {
    if (!newComp.name.trim()) return;
    const comp: Competitor = {
      id: `comp-${Date.now()}`,
      businessId: business.id,
      name: newComp.name.trim(),
      location: newComp.location || business.location || "Rajkot, Gujarat",
      website: newComp.website || null,
      gbpUrl: newComp.gbpUrl || null,
      rating: parseFloat((4.2 + Math.random() * 0.7).toFixed(1)),
      reviewCount: Math.floor(25 + Math.random() * 50),
      photoCount: Math.floor(15 + Math.random() * 30),
      activityLevel: Math.random() > 0.5 ? "high" : "medium",
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    setCompetitors((prev) => [...prev, comp]);
    setNewComp({ name: "", location: business.location || "Rajkot, Gujarat", website: "", gbpUrl: "" });
    setShowAddForm(false);
  };

  const handleRemove = (id: string) => {
    setCompetitors((prev) => prev.filter((c) => c.id !== id));
  };

  const handleAnalyzeCompetitors = async () => {
    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/ai/analyze-competitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business,
          competitors,
        }),
      });
      const data = await res.json();
      if (data.analysis) {
        setAnalysisResult(data.analysis);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const activityColor: Record<string, string> = {
    high: "text-emerald-700 bg-emerald-100/70 border-emerald-200",
    medium: "text-amber-700 bg-amber-100/70 border-amber-200",
    low: "text-red-700 bg-red-100/70 border-red-200",
  };

  const allEntries = [
    {
      id: "you",
      name: business.name,
      location: business.location,
      rating: business.rating,
      reviewCount: business.reviewCount,
      photoCount: business.photoCount,
      activityLevel: "high" as const,
      isYou: true,
    },
    ...competitors.map((c) => ({ ...c, isYou: false })),
  ];

  // Chart data
  const chartData = allEntries.map((e) => ({
    name: e.isYou ? `YOU (${business.name.slice(0, 12)}...)` : e.name.slice(0, 14),
    reviews: e.reviewCount || 0,
    photos: e.photoCount || 0,
    rating: (e.rating || 0) * 100, // scaled for chart visibility
  }));

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Competitor Analysis</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Benchmark your Google Business Profile performance against local competitors in your area.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowAddForm(!showAddForm)}
            className="h-8 text-xs"
          >
            <PlusCircle className="h-3.5 w-3.5 mr-1" />
            Add Competitor
          </Button>
          <Button
            size="sm"
            onClick={handleAnalyzeCompetitors}
            disabled={isAnalyzing}
            className="h-8 text-xs bg-primary text-primary-foreground"
          >
            {isAnalyzing ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 mr-1 animate-spin" />
                Analyzing Benchmarks...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 mr-1 text-blue-300" />
                Analyze Competitors
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Add form */}
      {showAddForm && (
        <Card className="border-2 border-primary/20 bg-muted/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Add Local Competitor</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Business Name *</Label>
                <Input
                  value={newComp.name}
                  onChange={(e) => setNewComp((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. London Hair Lounge"
                  className="h-8 text-xs bg-background"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Location</Label>
                <Input
                  value={newComp.location}
                  onChange={(e) => setNewComp((p) => ({ ...p, location: e.target.value }))}
                  placeholder="e.g. Mayfair, London"
                  className="h-8 text-xs bg-background"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Website</Label>
                <Input
                  value={newComp.website}
                  onChange={(e) => setNewComp((p) => ({ ...p, website: e.target.value }))}
                  placeholder="https://..."
                  className="h-8 text-xs bg-background"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Google Business Profile URL</Label>
                <Input
                  value={newComp.gbpUrl}
                  onChange={(e) => setNewComp((p) => ({ ...p, gbpUrl: e.target.value }))}
                  placeholder="https://maps.google.com/..."
                  className="h-8 text-xs bg-background"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAdd} className="h-8 text-xs bg-primary text-primary-foreground font-semibold">
                Save Competitor
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowAddForm(false)} className="h-8 text-xs">
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* AI Competitor Insights Banner / Card */}
      {analysisResult && (
        <Card className="border-blue-500/30 bg-blue-500/10 shadow-sm animate-fade-in">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                AI Competitor Insights & Strategic Diagnosis
              </CardTitle>
              <Badge variant="outline" className="text-[10px] bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/20">
                AI Analysis
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-foreground/90 leading-relaxed font-normal bg-card p-3.5 rounded-xl border border-border">
              {analysisResult.summary}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/20 text-xs space-y-1.5">
                <p className="font-semibold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Your Key Advantages
                </p>
                <ul className="space-y-1 text-emerald-950 dark:text-emerald-100">
                  {analysisResult.strengths.map((s, idx) => (
                    <li key={idx}>• {s}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/20 text-xs space-y-1.5">
                <p className="font-semibold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  Competitor Opportunities
                </p>
                <ul className="space-y-1 text-amber-950 dark:text-amber-100">
                  {analysisResult.weaknesses.map((w, idx) => (
                    <li key={idx}>• {w}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* AI Recommended Actions */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                AI Recommended Actions
              </h4>
              <div className="space-y-2">
                {analysisResult.recommendedActions.map((act) => (
                  <div
                    key={act.id}
                    className="p-3 rounded-xl bg-card border border-border flex items-center justify-between gap-3 shadow-xs"
                  >
                    <div className="space-y-0.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-foreground">{act.title}</span>
                        <span
                          className={cn(
                            "text-[10px] px-1.5 py-0.2 rounded-full font-medium capitalize",
                            act.priority === "high"
                              ? "bg-red-500/15 text-red-700 dark:text-red-400"
                              : act.priority === "medium"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          {act.priority}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">{act.description}</p>
                    </div>
                    {act.actionHref && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs flex-shrink-0"
                        onClick={() => router.push(act.actionHref!)}
                      >
                        Execute <ArrowRight className="h-3 w-3 ml-1" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Comparison Grid & Cards */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Head-to-Head Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 pr-4 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Business Metric
                  </th>
                  {allEntries.map((entry) => (
                    <th
                      key={entry.id}
                      className={cn(
                        "text-center py-3 px-4 text-xs font-medium uppercase tracking-wider",
                        entry.isYou ? "bg-primary/5 text-primary font-bold rounded-t-xl" : "text-muted-foreground"
                      )}
                    >
                      <div className="flex flex-col items-center gap-1">
                        {entry.isYou ? (
                          <span className="text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                            YOU
                          </span>
                        ) : (
                          <button
                            onClick={() => handleRemove(entry.id)}
                            className="text-muted-foreground hover:text-red-500 ml-auto"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                        <span className="truncate max-w-[110px] font-semibold text-foreground">
                          {entry.name}
                        </span>
                        <span className="text-[10px] font-normal text-muted-foreground flex items-center gap-0.5">
                          <MapPin className="h-2.5 w-2.5" />
                          {entry.location}
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {/* Rating */}
                <tr>
                  <td className="py-3.5 pr-4 text-xs font-medium">Google Rating</td>
                  {allEntries.map((entry) => (
                    <td key={entry.id} className={cn("py-3.5 px-4 text-center", entry.isYou && "bg-primary/5")}>
                      <div className="flex flex-col items-center gap-0.5">
                        <StarRating rating={entry.rating || 0} size="sm" />
                        <span className="text-xs font-bold">{entry.rating?.toFixed(1) ?? "—"} / 5.0</span>
                      </div>
                    </td>
                  ))}
                </tr>
                {/* Reviews */}
                <tr>
                  <td className="py-3.5 pr-4 text-xs font-medium">Total Reviews</td>
                  {allEntries.map((entry) => (
                    <td key={entry.id} className={cn("py-3.5 px-4 text-center", entry.isYou && "bg-primary/5")}>
                      <span className="text-sm font-bold text-foreground">
                        {entry.reviewCount?.toLocaleString() ?? "—"}
                      </span>
                    </td>
                  ))}
                </tr>
                {/* Photos */}
                <tr>
                  <td className="py-3.5 pr-4 text-xs font-medium">Photo Count</td>
                  {allEntries.map((entry) => (
                    <td key={entry.id} className={cn("py-3.5 px-4 text-center", entry.isYou && "bg-primary/5")}>
                      <span className="text-sm font-medium">
                        {entry.photoCount?.toLocaleString() ?? "—"}
                      </span>
                    </td>
                  ))}
                </tr>
                {/* Activity */}
                <tr>
                  <td className="py-3.5 pr-4 text-xs font-medium">Recent Activity</td>
                  {allEntries.map((entry) => (
                    <td key={entry.id} className={cn("py-3.5 px-4 text-center", entry.isYou && "bg-primary/5")}>
                      {entry.activityLevel ? (
                        <span
                          className={cn(
                            "text-xs font-semibold px-2.5 py-1 rounded-full border capitalize",
                            activityColor[entry.activityLevel]
                          )}
                        >
                          {entry.activityLevel}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Visual Chart Comparison */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Volume & Photo Benchmarks
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderColor: "#e2e8f0",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
                <Bar dataKey="reviews" name="Reviews" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="photos" name="Photos" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
