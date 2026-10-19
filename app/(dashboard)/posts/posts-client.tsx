"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  RefreshCw,
  Send,
  PlusCircle,
  Calendar,
  Tag,
  Edit3,
  CheckCircle2,
  Zap,
  Globe,
  Building2,
} from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import type { Post, Business } from "@/types";
import { BusinessSwitcherModal } from "@/components/business-switcher-modal";

interface GeneratedPost {
  title: string;
  body: string;
  imagePrompt: string;
}

export function PostsClient() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [locations, setLocations] = useState<Business[]>([]);
  const [userEmail, setUserEmail] = useState("");
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [business, setBusiness] = useState<{
    id?: string;
    name: string;
    category: string;
    location: string;
  }>({
    name: "My Business",
    category: "Local Business",
    location: "",
  });
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [generatedPost, setGeneratedPost] = useState<GeneratedPost | null>(null);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);

  // Form state
  const [postType, setPostType] = useState("UPDATE");
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("professional");
  const [language, setLanguage] = useState("English");
  const [cta, setCta] = useState("LEARN_MORE");
  const [ctaUrl, setCtaUrl] = useState("");

  const loadData = async () => {
    setLoadingPosts(true);
    try {
      const [postsRes, bizRes] = await Promise.all([
        fetch("/api/posts"),
        fetch("/api/business"),
      ]);
      const postsData = await postsRes.json();
      const bizData = await bizRes.json();

      if (bizData.business) {
        setBusiness({
          id: bizData.business.id,
          name: bizData.business.name || "My Business",
          category: bizData.business.category || "Local Business",
          location: bizData.business.location || "",
        });
      }
      if (bizData.locations) {
        setLocations(bizData.locations);
      }
      if (bizData.connectedAccount?.email) {
        setUserEmail(bizData.connectedAccount.email);
      }

      if (postsData.posts) {
        setPosts(postsData.posts);
      }
    } catch (err) {
      console.error("Failed to load posts:", err);
    } finally {
      setLoadingPosts(false);
    }
  };

  const handleSelectLocation = async (locationId: string) => {
    try {
      await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "select_location", locationId }),
      });
      await loadData();
    } catch (err) {
      console.error("Failed to select location:", err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setError("Please enter a topic for your post.");
      return;
    }
    setError(null);
    setGenerating(true);
    setGeneratedPost(null);
    setPublishedId(null);

    try {
      const res = await fetch("/api/posts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName: business?.name || "Local Business",
          businessCategory: business?.category || "Local Business",
          location: business?.location || "",
          postType,
          topic,
          tone,
          language,
          cta,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setGeneratedPost(data.post);
      setEditTitle(data.post.title || topic);
      setEditBody(data.post.body);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate post");
    } finally {
      setGenerating(false);
    }
  };

  const handlePublish = async () => {
    if (!generatedPost && !editBody) return;
    setPublishing(true);
    setError(null);

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editingPost ? editTitle : generatedPost?.title,
          body: editingPost ? editBody : generatedPost?.body,
          topicType: postType,
          ctaType: cta,
          ctaUrl: ctaUrl || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish");

      setPosts((prev) => [data.post, ...prev]);
      setPublishedId(data.post.id);
      setPublishNotice(
        data.message ||
          (data.publishedLiveToGoogle
            ? "Published live to Google Business Profile!"
            : "Post published and saved successfully.")
      );
      setTimeout(() => setPublishNotice(null), 5000);
      setShowCreateForm(false);
      setGeneratedPost(null);
    } catch (err: any) {
      setError(err?.message || "Failed to publish post to Google.");
    } finally {
      setPublishing(false);
    }
  };

  const postTypeLabels: Record<string, string> = {
    UPDATE: "Standard Update",
    OFFER: "Special Offer",
    EVENT: "Event Announcement",
  };

  return (
    <div className="p-3.5 sm:p-6 max-w-5xl mx-auto space-y-5 sm:space-y-6 animate-fade-in text-foreground">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Google Business Posts</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-blue-500/15 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/30">
              <Globe className="w-3 h-3" />
              Live Google Sync
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Create, schedule, and publish live posts for <strong className="text-foreground">{business.name}</strong> on Google Search & Maps.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          {locations.length > 1 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsSwitcherOpen(true)}
              className="text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/10 flex-1 sm:flex-initial"
            >
              <Building2 className="h-3.5 w-3.5" />
              Switch Business ({locations.length})
            </Button>
          )}
          <Link href="/automations" className="flex-1 sm:flex-initial">
            <Button
              variant="outline"
              className="bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 text-xs w-full sm:w-auto"
            >
              <Zap className="h-3.5 w-3.5 mr-1 text-amber-500 fill-amber-500" />
              Auto-Pilot
            </Button>
          </Link>
          <Button
            onClick={() => {
              setShowCreateForm(!showCreateForm);
              setGeneratedPost(null);
              setPublishedId(null);
            }}
            className="text-xs gap-1.5 flex-1 sm:flex-initial"
          >
            <PlusCircle className="h-4 w-4" />
            {showCreateForm ? "Close Form" : "Create Post"}
          </Button>
        </div>
      </div>

      {publishNotice && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            {publishNotice}
          </span>
          <button onClick={() => setPublishNotice(null)} className="opacity-70 hover:opacity-100 font-bold">✕</button>
        </div>
      )}

      {/* Create / Generate Form */}
      {showCreateForm && (
        <Card className="border border-primary/30 shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Create AI Google Business Post
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-xs font-semibold">Post Type</Label>
                <Select value={postType} onValueChange={setPostType}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UPDATE">Standard Update</SelectItem>
                    <SelectItem value="OFFER">Special Offer</SelectItem>
                    <SelectItem value="EVENT">Event</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Tone</Label>
                <Select value={tone} onValueChange={setTone}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="professional">Professional & Trusted</SelectItem>
                    <SelectItem value="friendly">Warm & Friendly</SelectItem>
                    <SelectItem value="promotional">Exciting & Promotional</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Call to Action (Button)</Label>
                <Select value={cta} onValueChange={setCta}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LEARN_MORE">Learn More</SelectItem>
                    <SelectItem value="CALL">Call Now</SelectItem>
                    <SelectItem value="BOOK">Book Appointment</SelectItem>
                    <SelectItem value="ORDER">Order Now</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold">Post Topic or Key Message</Label>
              <Input
                placeholder="e.g., We are offering 20% off consultations this week or Introducing new services"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1"
              />
            </div>

            {error && (
              <p className="text-xs text-red-500 font-medium">{error}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCreateForm(false)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleGenerate}
                disabled={generating}
                className="gap-1.5"
              >
                <Sparkles className={`h-3.5 w-3.5 ${generating ? "animate-spin" : ""}`} />
                {generating ? "Generating with AI..." : "Generate AI Post"}
              </Button>
            </div>

            {/* Generated Preview */}
            {generatedPost && (
              <div className="mt-6 p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-primary flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4" /> AI Generated Preview
                  </h4>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => setEditingPost(!editingPost)}
                  >
                    <Edit3 className="h-3 w-3 mr-1" />
                    {editingPost ? "Done Editing" : "Edit Post"}
                  </Button>
                </div>

                {editingPost ? (
                  <div className="space-y-2">
                    <Input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Title"
                    />
                    <Textarea
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      rows={4}
                    />
                  </div>
                ) : (
                  <div className="space-y-1">
                    {editTitle && <p className="font-bold text-sm">{editTitle}</p>}
                    <p className="text-xs text-foreground/90 whitespace-pre-line leading-relaxed">{editBody}</p>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
                  <Button
                    size="sm"
                    onClick={handlePublish}
                    disabled={publishing}
                    className="gap-1.5"
                  >
                    <Send className={`h-3.5 w-3.5 ${publishing ? "animate-spin" : ""}`} />
                    {publishing ? "Publishing to Google..." : "Publish Live to Google"}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Posts List */}
      <div className="space-y-4">
        {loadingPosts ? (
          <div className="text-center py-12">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto text-muted-foreground opacity-60" />
            <p className="text-xs text-muted-foreground mt-2">Loading posts from Google...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-16 px-4 border border-dashed border-border rounded-2xl text-muted-foreground bg-muted/5 space-y-3">
            <div className="w-12 h-12 rounded-full bg-muted/30 flex items-center justify-center mx-auto text-muted-foreground">
              <Globe className="h-6 w-6 opacity-60" />
            </div>
            <h3 className="text-base font-semibold text-foreground">No Google Posts Yet</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Your Google Business Profile ({business.name}) doesn&apos;t have any active posts yet. Click &quot;Create Post&quot; above to publish your first post to Google Search and Maps!
            </p>
            <div className="pt-2">
              <Button
                size="sm"
                onClick={() => setShowCreateForm(true)}
                className="text-xs gap-1.5"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Create First Google Post
              </Button>
            </div>
          </div>
        ) : (
          posts.map((post) => (
            <Card key={post.id} className="border border-border/80 shadow-xs hover:border-primary/40 transition-colors">
              <CardContent className="p-4 sm:p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-[11px] font-semibold">
                      {postTypeLabels[post.type] || post.type}
                    </Badge>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(post.publishedAt || post.createdAt)}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Published to Google
                  </span>
                </div>

                {post.title && <h3 className="text-sm font-bold text-foreground">{post.title}</h3>}
                <p className="text-xs text-muted-foreground whitespace-pre-line leading-relaxed">
                  {post.body}
                </p>

                {post.ctaType && (
                  <div className="pt-2">
                    <span className="inline-block text-[11px] font-semibold px-2.5 py-1 rounded-md bg-primary/10 text-primary border border-primary/20">
                      Button: {post.ctaType.replace(/_/g, " ")}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <BusinessSwitcherModal
        isOpen={isSwitcherOpen}
        onClose={() => setIsSwitcherOpen(false)}
        locations={locations}
        activeLocationId={business.id}
        onSelectLocation={handleSelectLocation}
        onRefresh={loadData}
        userEmail={userEmail}
      />
    </div>
  );
}
