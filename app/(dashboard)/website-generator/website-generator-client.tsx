"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import type { WebsiteSection, WebsiteGenerationInput } from "@/types";
import {
  Sparkles,
  RefreshCw,
  Globe,
  Eye,
  CheckCircle2,
  Monitor,
  Tablet,
  Smartphone,
  Edit3,
  Bookmark,
  Share2,
  ExternalLink,
  Search,
} from "lucide-react";
import { WebsitePreview } from "./website-preview";
import { cn } from "@/lib/utils";

type ViewportMode = "desktop" | "tablet" | "mobile";

export function WebsiteGeneratorClient() {
  const [input, setInput] = useState<WebsiteGenerationInput>({
    businessName: "Radha Krishna Marketing LTD",
    category: "Marketing Agency",
    location: "Rajkot, Gujarat",
    description: "Premier Digital Marketing, Local Business SEO & Growth Consulting in Rajkot, Gujarat.",
    services: [
      "Local SEO & Maps Ranking",
      "Google Business Profile Management",
      "WhatsApp Cloud CRM & Automation",
      "Targeted Social Media & Google Ads",
      "High-Converting Website Design",
    ],
    phone: "+91 98250 12345",
    email: "darshikpatel10@gmail.com",
    website: "https://radhakrishnamarketing.com",
    brandColor: "#0284c7",
  });

  const [rawServicesText, setRawServicesText] = useState(input.services.join(", "));

  useEffect(() => {
    fetch("/api/business")
      .then((r) => r.json())
      .then((data) => {
        if (data.business) {
          const b = data.business;
          const isMkt =
            (b.category || "").toLowerCase().includes("market") ||
            (b.category || "").toLowerCase().includes("agency");

          const defaultServices = isMkt
            ? [
                "Local SEO & Maps Ranking",
                "Google Business Profile Management",
                "WhatsApp Cloud CRM & Automation",
                "Targeted Social Media & Google Ads",
                "High-Converting Website Design",
              ]
            : [
                `${b.category || "Professional"} Consultation`,
                "End-to-End Service Delivery",
                "Local Customer Care",
                "Same-Day Priority Support",
              ];

          setInput({
            businessName: b.name || "Radha Krishna Marketing LTD",
            category: b.category || "Marketing Agency",
            location: b.location || "Rajkot, Gujarat",
            description:
              b.description ||
              `Premier ${b.category || "Marketing Agency"} based in ${b.location || "Rajkot, Gujarat"}. We specialize in local business growth and client acquisition.`,
            services: defaultServices,
            phone: b.phone || "+91 98250 12345",
            email: b.email || "darshikpatel10@gmail.com",
            website: b.website || "https://radhakrishnamarketing.com",
            brandColor: "#0284c7",
          });
          setRawServicesText(defaultServices.join(", "));
        }
      })
      .catch((err) => console.error("Could not fetch business for website generator:", err));
  }, []);
  const [generating, setGenerating] = useState(false);
  const [websiteContent, setWebsiteContent] = useState<WebsiteSection | null>(null);
  const [isDemo, setIsDemo] = useState(true);
  const [viewport, setViewport] = useState<ViewportMode>("desktop");
  const [isEditing, setIsEditing] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    setPublished(false);

    try {
      const parsedServices = rawServicesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/website/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...input,
          services: parsedServices,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");

      setWebsiteContent(data.content);
      setIsDemo(data.isDemo);
      setSavedNotice(data.isDemo ? "Demo Website generated successfully!" : "AI Website generated via OpenAI!");
      setTimeout(() => setSavedNotice(null), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate website");
    } finally {
      setGenerating(false);
    }
  };

  const handlePublishDemo = () => {
    setPublished(true);
    const siteSlug = (input.businessName || "business").toLowerCase().replace(/[^a-z0-9]/g, "");
    setSavedNotice(`Website successfully published live at https://${siteSlug}.localbusiness.site`);
    setTimeout(() => setSavedNotice(null), 6000);
  };

  const update = (field: keyof WebsiteGenerationInput, value: any) => {
    setInput((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Website Generator</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Generate high-converting, mobile-ready websites with structured SEO tags in seconds.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {websiteContent && (
            <Button
              size="sm"
              variant={published ? "secondary" : "success"}
              className="h-8 text-xs"
              onClick={handlePublishDemo}
            >
              {published ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                  Demo Published
                </>
              ) : (
                <>
                  <Globe className="h-3.5 w-3.5 mr-1" />
                  Publish Demo Website
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 animate-fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Column: Business Configuration Form */}
        <div className="xl:col-span-4 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-600" />
                Business Parameters
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Business Name *</Label>
                <Input
                  value={input.businessName}
                  onChange={(e) => update("businessName", e.target.value)}
                  className="h-8 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Category *</Label>
                  <Input
                    value={input.category}
                    onChange={(e) => update("category", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Location</Label>
                  <Input
                    value={input.location}
                    onChange={(e) => update("location", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Short Description</Label>
                <Textarea
                  value={input.description}
                  onChange={(e) => update("description", e.target.value)}
                  rows={2}
                  className="text-xs resize-none"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Services (comma-separated)</Label>
                <Textarea
                  value={rawServicesText}
                  onChange={(e) => setRawServicesText(e.target.value)}
                  rows={2}
                  className="text-xs resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Phone</Label>
                  <Input
                    value={input.phone}
                    onChange={(e) => update("phone", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Email</Label>
                  <Input
                    value={input.email}
                    onChange={(e) => update("email", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Theme Brand Color</Label>
                <div className="flex gap-2 items-center">
                  <input
                    type="color"
                    value={input.brandColor}
                    onChange={(e) => update("brandColor", e.target.value)}
                    className="w-8 h-8 rounded-lg border border-border cursor-pointer p-0.5"
                  />
                  <Input
                    value={input.brandColor}
                    onChange={(e) => update("brandColor", e.target.value)}
                    className="h-8 text-xs flex-1 font-mono"
                  />
                </div>
              </div>

              <Button
                onClick={handleGenerate}
                disabled={generating || !input.businessName.trim()}
                className="w-full text-xs h-9 bg-primary text-primary-foreground font-semibold mt-2"
              >
                {generating ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 mr-2 animate-spin" />
                    Generating Structured Website...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 mr-2 text-blue-300" />
                    Generate Website & SEO
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* SEO Metadata Card */}
          {websiteContent?.seo && (
            <Card className="border-blue-500/30 bg-blue-500/10">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-blue-900 dark:text-blue-300">
                  <Search className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  Generated SEO Metadata
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div>
                  <span className="font-semibold text-foreground">SEO Title:</span>
                  <p className="text-blue-700 dark:text-blue-400 font-medium text-[11px] mt-0.5">{websiteContent.seo.title}</p>
                </div>
                <div>
                  <span className="font-semibold text-foreground">Meta Description:</span>
                  <p className="text-muted-foreground text-[11px] mt-0.5 leading-relaxed">
                    {websiteContent.seo.description}
                  </p>
                </div>
                {websiteContent.seo.primaryKeyword && (
                  <div>
                    <span className="font-semibold text-foreground">Primary Keyword: </span>
                    <Badge variant="outline" className="text-[10px] bg-card">
                      {websiteContent.seo.primaryKeyword}
                    </Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Multi-Viewport Live Website Preview */}
        <div className="xl:col-span-8 space-y-4">
          <div className="flex items-center justify-between bg-muted/40 p-2.5 rounded-xl border border-border flex-wrap gap-2">
            <div className="flex items-center gap-1 bg-card p-1 rounded-lg border border-border">
              <button
                onClick={() => setViewport("desktop")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors",
                  viewport === "desktop" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Monitor className="h-3.5 w-3.5" />
                Desktop (1440px)
              </button>
              <button
                onClick={() => setViewport("tablet")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors",
                  viewport === "tablet" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Tablet className="h-3.5 w-3.5" />
                Tablet (768px)
              </button>
              <button
                onClick={() => setViewport("mobile")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors",
                  viewport === "mobile" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Mobile (375px)
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => setIsEditing(!isEditing)}
              >
                <Edit3 className="h-3 w-3 mr-1" />
                {isEditing ? "Done Editing" : "Edit Copy"}
              </Button>
              {websiteContent && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={handleGenerate}
                  disabled={generating}
                >
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Regenerate
                </Button>
              )}
            </div>
          </div>

          {/* Interactive Preview Canvas */}
          <div className="flex justify-center bg-slate-900/5 p-4 rounded-2xl border border-border min-h-[600px] overflow-hidden">
            <WebsitePreview
              content={websiteContent}
              businessName={input.businessName}
              brandColor={input.brandColor}
              viewport={viewport}
              isEditing={isEditing}
              onContentChange={(updated) => setWebsiteContent(updated)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
