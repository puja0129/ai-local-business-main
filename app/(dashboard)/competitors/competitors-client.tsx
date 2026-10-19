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
  ExternalLink,
  Target,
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

export function CompetitorsClient() {
  const router = useRouter();
  const [business, setBusiness] = useState<Business | null>(null);
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newComp, setNewComp] = useState({
    name: "",
    location: "Bodakdev, Ahmedabad, Gujarat",
    website: "",
    rating: "4.5",
    reviewCount: "25",
  });
  const [isScanning, setIsScanning] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<CompetitorAnalysisResult | null>(null);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const loadCompetitors = async () => {
    try {
      const res = await fetch("/api/competitors");
      const data = await res.json();
      if (data.business) setBusiness(data.business);
      if (data.competitors && data.competitors.length > 0) {
        setCompetitors(data.competitors);
      }
      if (data.comparisonSummary) {
        setAnalysisResult(data.comparisonSummary);
      }
    } catch (err) {
      console.error("[Competitors] Error loading:", err);
    }
  };

  useEffect(() => {
    loadCompetitors();
  }, []);

  const handleScanNearby = async () => {
    setIsScanning(true);
    try {
      const res = await fetch("/api/competitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "scan" }),
      });
      const data = await res.json();
      if (data.competitors) {
        setCompetitors(data.competitors);
      }
      if (data.comparisonSummary) {
        setAnalysisResult(data.comparisonSummary);
      }
      setToastNotice(data.message || "Scanned top 10 competitors within 3 km radius!");
      setTimeout(() => setToastNotice(null), 4000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsScanning(false);
    }
  };

  const handleManualAdd = async () => {
    if (!newComp.name.trim()) return;
    try {
      const res = await fetch("/api/competitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newComp),
      });
      const data = await res.json();
      if (data.competitor) {
        setCompetitors((prev) => [data.competitor, ...prev]);
        setShowAddForm(false);
        setNewComp({
          name: "",
          location: business?.location || "Ahmedabad",
          website: "",
          rating: "4.5",
          reviewCount: "25",
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAnalyzeWithGemini = async () => {
    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/ai/analyze-competitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ business, competitors }),
      });
      const data = await res.json();
      if (data.analysis) {
        setAnalysisResult(data.analysis);
        setToastNotice("Generated AI Strategy: How to beat competitors in Local Search!");
        setTimeout(() => setToastNotice(null), 4000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const allEntries = [
    {
      id: "you",
      name: business?.name || "Your Business Profile",
      location: business?.location || "",
      rating: business?.rating || 4.9,
      reviewCount: business?.reviewCount || 28,
      photoCount: business?.photoCount || 15,
      website: business?.website || "",
      isYou: true,
    },
    ...competitors.map((c) => ({ ...c, isYou: false })),
  ];

  const chartData = allEntries.slice(0, 7).map((e) => ({
    name: e.isYou ? `YOU (${(business?.name || "You").slice(0, 10)})` : e.name.slice(0, 12),
    reviews: e.reviewCount || 0,
    photos: e.photoCount || 0,
    rating: (e.rating || 0) * 10,
  }));

  return (
    <div className="p-3.5 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6 animate-fade-in text-foreground">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Competitor Benchmarks & Strategy</h1>
            <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20">
              Places API (3 km)
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Real Google Places top 10 competitors within 3 km of{" "}
            <strong className="text-foreground">{business?.name || "your business"}</strong>.
          </p>
        </div>
        <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto">
          <Button
            size="sm"
            variant="outline"
            onClick={handleScanNearby}
            disabled={isScanning}
            className="h-8 text-xs gap-1.5 flex-1 sm:flex-initial"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isScanning && "animate-spin")} />
            {isScanning ? "Scanning..." : "Scan Nearby (3 km)"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowAddForm(!showAddForm)}
            className="h-8 text-xs gap-1.5 flex-1 sm:flex-initial"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Add Custom
          </Button>
          <Button
            size="sm"
            onClick={handleAnalyzeWithGemini}
            disabled={isAnalyzing}
            className="h-8 text-xs gap-1.5 bg-primary text-primary-foreground shadow-xs w-full sm:w-auto"
          >
            <Sparkles className={cn("h-3.5 w-3.5", isAnalyzing && "animate-spin")} />
            {isAnalyzing ? "Gemini Strategizing..." : "AI: How to Beat Them"}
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

      {/* Manual Add Form */}
      {showAddForm && (
        <Card className="border-2 border-primary/20 bg-muted/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Track New Competitor</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Business Name *</Label>
                <Input
                  value={newComp.name}
                  onChange={(e) => setNewComp((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Apex Digital Marketing"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Location</Label>
                <Input
                  value={newComp.location}
                  onChange={(e) => setNewComp((p) => ({ ...p, location: e.target.value }))}
                  placeholder="e.g. Bodakdev, Ahmedabad"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Website URL</Label>
                <Input
                  value={newComp.website}
                  onChange={(e) => setNewComp((p) => ({ ...p, website: e.target.value }))}
                  placeholder="https://..."
                  className="h-8 text-xs"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleManualAdd} className="h-8 text-xs">
                Save Competitor
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowAddForm(false)} className="h-8 text-xs">
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Gemini Strategy: How to Beat Them */}
      {analysisResult && (
        <Card className="border border-primary/30 bg-primary/5 shadow-xs overflow-hidden">
          <CardHeader className="pb-3 border-b border-primary/20 bg-primary/10">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              <CardTitle className="text-base font-bold text-foreground">
                Gemini Strategy: How to Outrank & Beat Them
              </CardTitle>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{analysisResult.summary}</p>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 bg-background/80 rounded-xl border border-emerald-500/30 space-y-2">
                <h3 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 uppercase tracking-wide">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Your Key Advantages
                </h3>
                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  {analysisResult.strengths?.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-emerald-500 font-bold">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 bg-background/80 rounded-xl border border-rose-500/30 space-y-2">
                <h3 className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5 uppercase tracking-wide">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Competitor Gaps to Exploit
                </h3>
                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  {analysisResult.weaknesses?.map((w, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-rose-500 font-bold">•</span>
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Action Checklist */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Prioritized Action Plan
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {analysisResult.recommendedActions?.map((act: any, i: number) => (
                  <div
                    key={act.id || i}
                    onClick={() => act.actionHref && router.push(act.actionHref)}
                    className="p-3 bg-background rounded-xl border border-border/80 hover:border-primary/50 transition-all cursor-pointer flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <Badge
                          variant="secondary"
                          className={cn(
                            "text-[10px] font-bold uppercase",
                            act.priority === "high"
                              ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                              : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          )}
                        >
                          {act.priority} priority
                        </Badge>
                      </div>
                      <p className="font-semibold text-xs text-foreground group-hover:text-primary transition-colors">
                        {act.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">
                        {act.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-medium text-primary mt-2 group-hover:translate-x-0.5 transition-transform">
                      <span>Execute Action</span>
                      <ArrowRight className="h-3 w-3" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Side-by-Side Comparison Table */}
      <Card className="border border-border/80 shadow-xs">
        <CardHeader className="pb-3 border-b border-border/60">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Side-by-Side Competitor Comparison Table
            </CardTitle>
            <span className="text-xs text-muted-foreground">
              {competitors.length} Competitors Tracked
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/50 border-b border-border/60 text-muted-foreground">
              <tr>
                <th className="py-3 px-4 font-semibold">Business Name</th>
                <th className="py-3 px-4 font-semibold">Location</th>
                <th className="py-3 px-4 font-semibold">Rating</th>
                <th className="py-3 px-4 font-semibold text-center">Reviews</th>
                <th className="py-3 px-4 font-semibold text-center">Photos</th>
                <th className="py-3 px-4 font-semibold">Website</th>
                <th className="py-3 px-4 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {allEntries.map((c) => (
                <tr
                  key={c.id}
                  className={cn(
                    "hover:bg-muted/30 transition-colors",
                    c.isYou && "bg-primary/5 font-semibold"
                  )}
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground truncate max-w-[220px]">
                        {c.name}
                      </span>
                      {c.isYou && (
                        <Badge className="bg-primary text-primary-foreground text-[10px] px-1.5 py-0">
                          YOU
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-muted-foreground truncate max-w-[200px]">
                    {c.location || "Local Area"}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-1.5">
                      <StarRating rating={c.rating || 0} size="sm" />
                      <span className="font-bold text-foreground">{c.rating || "—"}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-center font-bold text-foreground">
                    {c.reviewCount || 0}
                  </td>
                  <td className="py-3.5 px-4 text-center font-bold text-foreground">
                    {c.photoCount || 0}
                  </td>
                  <td className="py-3.5 px-4">
                    {c.website ? (
                      <a
                        href={c.website.startsWith("http") ? c.website : `https://${c.website}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        <Globe className="h-3 w-3" />
                        <span className="truncate max-w-[120px]">Visit Site</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {c.isYou ? (
                      <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-500/30">
                        Primary Profile
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px]">
                        Nearby 3 km
                      </Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Visual Chart Card */}
      <Card className="border border-border/80 shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            Review & Media Benchmark Chart
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
                <Bar dataKey="reviews" name="Google Reviews" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="photos" name="Photos / Media" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
