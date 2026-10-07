"use client";

import { useState } from "react";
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
import { DEMO_BUSINESS, DEMO_POSTS } from "@/lib/demo-data";
import {
  Sparkles,
  RefreshCw,
  Send,
  PlusCircle,
  Calendar,
  Tag,
  Edit3,
  CheckCircle2,
  FlaskConical,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import type { Post } from "@/types";

interface GeneratedPost {
  title: string;
  body: string;
  imagePrompt: string;
}

export function PostsClient() {
  const [posts, setPosts] = useState<Post[]>(DEMO_POSTS);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [generatedPost, setGeneratedPost] = useState<GeneratedPost | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [postType, setPostType] = useState("UPDATE");
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("professional");
  const [language, setLanguage] = useState("English");
  const [cta, setCta] = useState("Learn More");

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
          businessName: DEMO_BUSINESS.name,
          businessCategory: DEMO_BUSINESS.category,
          location: DEMO_BUSINESS.location,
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
      setEditTitle(data.post.title);
      setEditBody(data.post.body);
      setIsDemo(data.isDemo);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate post");
    } finally {
      setGenerating(false);
    }
  };

  const handlePublish = async () => {
    if (!generatedPost) return;
    setPublishing(true);

    await new Promise((r) => setTimeout(r, 1200));

    const newPost: Post = {
      id: `post-${Date.now()}`,
      businessId: DEMO_BUSINESS.id,
      googlePostId: null,
      type: postType as Post["type"],
      title: editingPost ? editTitle : generatedPost.title,
      body: editingPost ? editBody : generatedPost.body,
      ctaType: "LEARN_MORE",
      ctaUrl: null,
      imageUrl: null,
      status: "demo_published",
      publishedAt: new Date().toISOString(),
      isDemo: true,
      createdAt: new Date().toISOString(),
    };

    setPosts((prev) => [newPost, ...prev]);
    setPublishedId(newPost.id);
    setPublishing(false);
  };

  const postTypeLabels: Record<string, string> = {
    UPDATE: "Update",
    OFFER: "Offer",
    EVENT: "Event",
  };

  const statusColors: Record<string, string> = {
    demo_published: "success",
    published: "success",
    draft: "secondary",
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Posts</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Create and publish Google Business Profile posts with AI.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/automations">
            <Button
              variant="outline"
              className="bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
            >
              <Zap className="h-4 w-4 mr-1.5 text-amber-500 fill-amber-500" />
              Auto-Pilot Rules
            </Button>
          </Link>
          <Button onClick={() => { setShowCreateForm(true); setGeneratedPost(null); setPublishedId(null); }}>
            <PlusCircle className="h-4 w-4 mr-1.5" />
            Create AI Post
          </Button>
        </div>
      </div>

      {/* Create form */}
      {showCreateForm && (
        <Card className="border-2 border-primary/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-blue-500" />
              Create AI Post
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Post Type</Label>
                <Select value={postType} onValueChange={setPostType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UPDATE">Update</SelectItem>
                    <SelectItem value="OFFER">Offer</SelectItem>
                    <SelectItem value="EVENT">Event</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Tone</Label>
                <Select value={tone} onValueChange={setTone}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="friendly">Friendly</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                    <SelectItem value="promotional">Promotional</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Language</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="English">English</SelectItem>
                    <SelectItem value="Spanish">Spanish</SelectItem>
                    <SelectItem value="French">French</SelectItem>
                    <SelectItem value="German">German</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Call to Action</Label>
                <Select value={cta} onValueChange={setCta}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Book Now">Book Now</SelectItem>
                    <SelectItem value="Learn More">Learn More</SelectItem>
                    <SelectItem value="Call Now">Call Now</SelectItem>
                    <SelectItem value="Order Online">Order Online</SelectItem>
                    <SelectItem value="Sign Up">Sign Up</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Topic / What to post about</Label>
              <Input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Weekend Special Offer, New Service Launch, Holiday Hours..."
              />
            </div>

            {error && (
              <p className="text-xs text-red-600 bg-red-50 p-2 rounded-lg border border-red-200">
                {error}
              </p>
            )}

            <Button
              onClick={handleGenerate}
              disabled={generating}
              className="w-full"
            >
              {generating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-1.5 animate-spin" />
                  Generating Post...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-1.5" />
                  Generate Post
                </>
              )}
            </Button>

            {/* Preview */}
            {generatedPost && !publishedId && (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">Post Preview</span>
                  {isDemo && (
                    <Badge variant="demo" className="text-[10px]">
                      <FlaskConical className="h-2.5 w-2.5 mr-1" />
                      Demo AI
                    </Badge>
                  )}
                </div>

                {/* Google Business Post Card */}
                <div className="border border-border rounded-xl overflow-hidden">
                  <div className="bg-card p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-xs font-bold text-primary">A</span>
                      </div>
                      <div>
                        <p className="text-xs font-semibold">{DEMO_BUSINESS.name}</p>
                        <p className="text-xs text-muted-foreground">Google Business Profile</p>
                      </div>
                    </div>
                    {editingPost ? (
                      <div className="space-y-2">
                        <Input
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="font-semibold text-sm"
                        />
                        <Textarea
                          value={editBody}
                          onChange={(e) => setEditBody(e.target.value)}
                          className="text-sm"
                          rows={4}
                        />
                      </div>
                    ) : (
                      <>
                        <h3 className="font-semibold text-sm mb-2">
                          {editTitle}
                        </h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {editBody}
                        </p>
                      </>
                    )}
                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                      <span className="text-xs text-blue-600 font-medium">
                        {cta} →
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {postTypeLabels[postType]}
                      </Badge>
                    </div>
                  </div>
                  {generatedPost.imagePrompt && (
                    <div className="bg-muted px-4 py-2 border-t border-border">
                      <p className="text-[10px] text-muted-foreground">
                        💡 Image concept: {generatedPost.imagePrompt}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={handleGenerate}>
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Regenerate
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingPost(!editingPost)}
                  >
                    <Edit3 className="h-3 w-3 mr-1" />
                    {editingPost ? "Preview" : "Edit"}
                  </Button>
                  <Button
                    size="sm"
                    variant="success"
                    className="ml-auto"
                    onClick={handlePublish}
                    disabled={publishing}
                  >
                    {publishing ? (
                      <><RefreshCw className="h-3 w-3 mr-1 animate-spin" />Publishing...</>
                    ) : (
                      <><Send className="h-3 w-3 mr-1" />Publish (Demo)</>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Published success */}
            {publishedId && (
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-emerald-700">
                    Post saved! (Demo Mode)
                  </p>
                  <p className="text-xs text-emerald-600 mt-0.5">
                    In production with Google Business Profile API access, this post would be published to your listing.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Posts list */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Recent Posts
        </h2>
        <div className="space-y-3">
          {posts.map((post) => (
            <Card key={post.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                      <Badge variant="outline" className="text-[10px]">
                        {postTypeLabels[post.type]}
                      </Badge>
                      <Badge
                        variant={statusColors[post.status] as "success" | "secondary"}
                        className="text-[10px]"
                      >
                        {post.status === "demo_published" ? "Demo Published" : post.status}
                      </Badge>
                      {post.isDemo && (
                        <Badge variant="demo" className="text-[10px]">Demo</Badge>
                      )}
                    </div>
                    <h3 className="font-semibold text-sm">{post.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {post.body}
                    </p>
                    {post.publishedAt && (
                      <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(post.publishedAt)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
