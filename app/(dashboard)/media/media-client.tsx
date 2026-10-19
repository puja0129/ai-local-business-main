"use client";

import { useState, useEffect, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import type { MediaItem, VideoConcept, Business } from "@/types";
import type { ImageStyle, ImagePurpose } from "@/lib/ai/image-assistant";
import {
  Upload,
  Image as ImageIcon,
  Video,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Play,
  Wand2,
  Trash2,
  CheckCircle2,
  Eye,
  X,
  Clapperboard,
  Film,
  Download,
  Globe,
  Building2,
  Copy,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BusinessSwitcherModal } from "@/components/business-switcher-modal";

interface UploadingFile {
  id: string;
  name: string;
  size: number;
  type: string;
  progress: number;
  status: "uploading" | "done" | "error";
  previewUrl?: string;
}

const IMAGE_STYLES: ImageStyle[] = ["Professional", "Luxury", "Modern", "Promotional", "Minimal"];
const IMAGE_PURPOSES: ImagePurpose[] = ["Google Business", "Social Media", "Website", "Promotion"];

export function MediaClient() {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [locations, setLocations] = useState<Business[]>([]);
  const [userEmail, setUserEmail] = useState("");
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [business, setBusiness] = useState<{ id?: string; name: string; category: string; location: string }>({
    name: "Connecting to Google...",
    category: "Google Business Profile",
    location: "",
  });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<UploadingFile[]>([]);
  const [activeTab, setActiveTab] = useState<"photos" | "ai_image" | "videos">("photos");
  const [previewModalUrl, setPreviewModalUrl] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // AI Image State
  const [imgTopic, setImgTopic] = useState("");
  const [imgStyle, setImgStyle] = useState<ImageStyle>("Professional");
  const [imgPurpose, setImgPurpose] = useState<ImagePurpose>("Google Business");
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedImgResult, setGeneratedImgResult] = useState<{
    url: string;
    title: string;
    isDemo: boolean;
  } | null>(null);

  // AI Video Concept State
  const [vidTopic, setVidTopic] = useState("");
  const [vidOffer, setVidOffer] = useState("");
  const [vidDuration, setVidDuration] = useState(15);
  const [vidTone, setVidTone] = useState("Engaging & Premium");
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [generatedVideoConcept, setGeneratedVideoConcept] = useState<VideoConcept | null>(null);

  // Gemini Caption State
  const [captionModalOpen, setCaptionModalOpen] = useState(false);
  const [captionTargetItem, setCaptionTargetItem] = useState<MediaItem | null>(null);
  const [generatedCaption, setGeneratedCaption] = useState("");
  const [isGeneratingCaption, setIsGeneratingCaption] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const handleGenerateCaption = async (item?: MediaItem) => {
    const target = item || captionTargetItem;
    if (!target) return;
    setCaptionTargetItem(target);
    setCaptionModalOpen(true);
    setIsGeneratingCaption(true);
    setCopiedCaption(false);
    try {
      const res = await fetch("/api/media/caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName: business.name,
          businessCategory: business.category,
          mediaType: target.mediaType,
          topic: target.fileName,
        }),
      });
      const data = await res.json();
      if (data.caption) {
        setGeneratedCaption(data.caption);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingCaption(false);
    }
  };

  const triggerNotice = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [mediaRes, bizRes] = await Promise.all([
        fetch("/api/media"),
        fetch("/api/business"),
      ]);
      const mediaData = await mediaRes.json();
      const bizData = await bizRes.json();

      if (bizData.business) {
        setBusiness({
          id: bizData.business.id,
          name: bizData.business.name || "My Business",
          category: bizData.business.category || "Local Business",
          location: bizData.business.location || "",
        });
        if (!imgTopic) {
          setImgTopic(`${bizData.business.name} storefront and welcoming customer area`);
        }
        if (!vidTopic) {
          setVidTopic(`${bizData.business.category} services and customer experience`);
        }
      }
      if (bizData.locations) {
        setLocations(bizData.locations);
      }
      if (bizData.connectedAccount?.email) {
        setUserEmail(bizData.connectedAccount.email);
      }

      if (mediaData.media) {
        setMedia(mediaData.media);
      }
    } catch (err) {
      console.error("Failed to load media:", err);
    } finally {
      setLoading(false);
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

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newUploads: UploadingFile[] = acceptedFiles.map((file) => ({
      id: `upload-${Date.now()}-${Math.random()}`,
      name: file.name,
      size: file.size,
      type: file.type,
      progress: 0,
      status: "uploading" as const,
      previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
    }));

    setUploading((prev) => [...prev, ...newUploads]);

    newUploads.forEach(async (upload) => {
      // Simulate progress bar then save to API
      let progress = 0;
      const interval = setInterval(() => {
        progress += 35;
        if (progress >= 100) {
          progress = 100;
          clearInterval(interval);
        }
      }, 100);

      try {
        const isVideo = upload.type.startsWith("video/");
        const fileUrl = upload.previewUrl || "https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=600";

        const res = await fetch("/api/media", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName: upload.name,
            fileUrl,
            mediaType: isVideo ? "VIDEO" : "PHOTO",
            mimeType: upload.type || "image/jpeg",
            sizeBytes: upload.size,
          }),
        });

        const data = await res.json();
        if (data.mediaItem) {
          setMedia((prev) => [data.mediaItem, ...prev]);
          triggerNotice(
            data.publishedLiveToGoogle
              ? `${upload.name} published live to Google Business Profile!`
              : `${upload.name} uploaded successfully.`
          );
        }
      } catch (err) {
        console.error("Failed to upload media:", err);
      } finally {
        setUploading((prev) =>
          prev.map((u) => (u.id === upload.id ? { ...u, progress: 100, status: "done" } : u))
        );
      }
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".jpg", ".jpeg", ".png", ".webp"],
      "video/*": [".mp4", ".mov", ".webm"],
    },
    maxSize: 50 * 1024 * 1024,
  });

  const handleDeleteMedia = async (id: string) => {
    try {
      await fetch(`/api/media?id=${id}`, { method: "DELETE" });
      setMedia((prev) => prev.filter((m) => m.id !== id));
      triggerNotice("Media item deleted.");
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateAIImage = async () => {
    setIsGeneratingImage(true);
    try {
      const res = await fetch("/api/ai/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: imgTopic,
          style: imgStyle,
          purpose: imgPurpose,
          businessName: business.name,
          businessCategory: business.category,
        }),
      });
      const data = await res.json();
      if (data.imageUrl) {
        setGeneratedImgResult({
          url: data.imageUrl,
          title: data.title || imgTopic,
          isDemo: data.isDemo,
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleSaveGeneratedImage = async () => {
    if (!generatedImgResult) return;
    try {
      const res = await fetch("/api/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: `${generatedImgResult.title}.jpg`,
          fileUrl: generatedImgResult.url,
          mediaType: "PHOTO",
          mimeType: "image/jpeg",
          sizeBytes: 450000,
        }),
      });
      const data = await res.json();
      if (data.mediaItem) {
        setMedia((prev) => [data.mediaItem, ...prev]);
        setGeneratedImgResult(null);
        triggerNotice("AI image saved to your business media gallery.");
        setActiveTab("photos");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateAIVideoConcept = async () => {
    setIsGeneratingVideo(true);
    try {
      const res = await fetch("/api/ai/video-concept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: vidTopic || `${business.category} overview`,
          offer: vidOffer,
          durationSeconds: vidDuration,
          tone: vidTone,
          businessName: business.name,
          businessCategory: business.category,
        }),
      });
      const data = await res.json();
      if (data.concept) {
        setGeneratedVideoConcept(data.concept);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const photos = media.filter((m) => m.mediaType === "PHOTO");
  const videos = media.filter((m) => m.mediaType === "VIDEO");

  return (
    <div className="p-3.5 sm:p-6 max-w-6xl mx-auto space-y-5 sm:space-y-6 animate-fade-in text-foreground">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Media & AI Studio</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30">
              <Globe className="w-3 h-3" />
              Live Google Sync
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Manage photos and media for <strong className="text-foreground">{business.name}</strong> on Google Business Profile.
          </p>
        </div>
        {locations.length > 1 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsSwitcherOpen(true)}
            className="text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/10 w-full sm:w-auto"
          >
            <Building2 className="h-3.5 w-3.5" />
            Switch Business ({locations.length})
          </Button>
        )}
      </div>

      {notification && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-400 animate-fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border pb-1">
        <button
          onClick={() => setActiveTab("photos")}
          className={cn(
            "px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px flex items-center gap-2",
            activeTab === "photos"
              ? "border-primary text-foreground font-semibold"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <ImageIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          Photos ({photos.length})
        </button>
        <button
          onClick={() => setActiveTab("ai_image")}
          className={cn(
            "px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px flex items-center gap-2",
            activeTab === "ai_image"
              ? "border-primary text-foreground font-semibold"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Sparkles className="h-4 w-4 text-amber-500" />
          Create Image with AI
        </button>
        <button
          onClick={() => setActiveTab("videos")}
          className={cn(
            "px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px flex items-center gap-2",
            activeTab === "videos"
              ? "border-primary text-foreground font-semibold"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Clapperboard className="h-4 w-4 text-purple-600 dark:text-purple-400" />
          Videos & AI Reels ({videos.length})
        </button>
      </div>

      {/* TAB 1: PHOTOS & UPLOADS */}
      {activeTab === "photos" && (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-4">
              <div
                {...getRootProps()}
                className={cn(
                  "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors",
                  isDragActive
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50 hover:bg-muted/30"
                )}
              >
                <input {...getInputProps()} />
                <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm font-medium">
                  {isDragActive ? "Drop images here..." : "Drag & drop photos or click to browse"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Upload photos directly to your live Google Business Profile (JPG, PNG, WEBP)
                </p>
              </div>

              {uploading.filter((u) => u.type.startsWith("image/")).length > 0 && (
                <div className="mt-4 space-y-2">
                  {uploading
                    .filter((u) => u.type.startsWith("image/"))
                    .map((item) => (
                      <div key={item.id} className="p-2.5 rounded-lg border border-border bg-muted/20 text-xs">
                        <div className="flex justify-between mb-1">
                          <span className="font-medium truncate max-w-[200px]">{item.name}</span>
                          <span>{item.progress}%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-primary h-full transition-all duration-300"
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Photo Gallery Grid */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold">Google Business Photos ({photos.length})</h2>
              <span className="text-xs text-muted-foreground">Photos visible on Google Maps & Search</span>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto text-muted-foreground opacity-60" />
                <p className="text-xs text-muted-foreground mt-2">Loading photos from Google...</p>
              </div>
            ) : photos.length === 0 ? (
              <div className="text-center py-16 px-4 border border-dashed border-border rounded-2xl text-muted-foreground bg-muted/5 space-y-3">
                <div className="w-12 h-12 rounded-full bg-muted/30 flex items-center justify-center mx-auto text-muted-foreground">
                  <ImageIcon className="h-6 w-6 opacity-60" />
                </div>
                <h3 className="text-base font-semibold text-foreground">No Photos Uploaded Yet</h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Your Google Business Profile ({business.name}) doesn&apos;t have any uploaded photos yet. Drag &amp; drop photos above or use the AI Image Studio to generate images!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {photos.map((item) => (
                  <div
                    key={item.id}
                    className="group relative rounded-xl overflow-hidden border border-border bg-muted aspect-square shadow-sm"
                  >
                    <img
                      src={item.fileUrl}
                      alt={item.fileName}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <Button
                        size="icon"
                        variant="secondary"
                        className="h-8 w-8 rounded-full bg-white/90 text-slate-900 hover:bg-white"
                        onClick={() => setPreviewModalUrl(item.fileUrl)}
                        title="View Photo"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="secondary"
                        className="h-8 w-8 rounded-full bg-blue-600 text-white hover:bg-blue-700"
                        onClick={() => handleGenerateCaption(item)}
                        title="Write Caption with Gemini"
                      >
                        <Sparkles className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="destructive"
                        className="h-8 w-8 rounded-full"
                        onClick={() => handleDeleteMedia(item.id)}
                        title="Delete Photo"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="absolute bottom-2 left-2 right-2">
                      <span className="text-[10px] bg-black/70 backdrop-blur-sm text-white px-2 py-0.5 rounded-md truncate block">
                        {item.fileName}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AI IMAGE ASSISTANT */}
      {activeTab === "ai_image" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-500" />
                Create Image with AI
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <Label className="text-xs">Business Context</Label>
                <Input
                  value={`${business.name} (${business.category})`}
                  disabled
                  className="h-8 text-xs bg-muted/40"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Image Topic / Scene *</Label>
                <Textarea
                  value={imgTopic}
                  onChange={(e) => setImgTopic(e.target.value)}
                  placeholder="Describe the promotional image you want to generate..."
                  rows={3}
                  className="text-xs resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Visual Style</Label>
                  <select
                    value={imgStyle}
                    onChange={(e) => setImgStyle(e.target.value as ImageStyle)}
                    className="w-full h-8 rounded-md border border-border bg-background text-foreground text-xs px-2"
                  >
                    {IMAGE_STYLES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Target Purpose</Label>
                  <select
                    value={imgPurpose}
                    onChange={(e) => setImgPurpose(e.target.value as ImagePurpose)}
                    className="w-full h-8 rounded-md border border-border bg-background text-foreground text-xs px-2"
                  >
                    {IMAGE_PURPOSES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Button
                onClick={handleGenerateAIImage}
                disabled={isGeneratingImage || !imgTopic.trim()}
                className="w-full text-xs h-9 bg-primary text-primary-foreground font-semibold"
              >
                {isGeneratingImage ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 mr-2 animate-spin" />
                    Generating Commercial Imagery...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-3.5 w-3.5 mr-2" />
                    Generate AI Concept
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* AI Result Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Generated Visual Output</CardTitle>
            </CardHeader>
            <CardContent>
              {generatedImgResult ? (
                <div className="space-y-3">
                  <div className="relative rounded-xl overflow-hidden border border-border aspect-square bg-muted">
                    <img
                      src={generatedImgResult.url}
                      alt={generatedImgResult.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium truncate">{generatedImgResult.title}</p>
                    <Button
                      size="sm"
                      onClick={handleSaveGeneratedImage}
                      className="text-xs h-8 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                      Save to Google Photos
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground border-2 border-dashed border-border rounded-xl">
                  <Sparkles className="h-8 w-8 mb-2 opacity-30" />
                  <p className="text-sm font-medium">No Image Generated Yet</p>
                  <p className="text-xs mt-1">Configure options on the left and click Generate AI Concept.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: VIDEOS & REELS */}
      {activeTab === "videos" && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Clapperboard className="h-4 w-4 text-purple-500" />
                AI Video Reel Storyboard Generator
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Topic / Product</Label>
                  <Input
                    value={vidTopic}
                    onChange={(e) => setVidTopic(e.target.value)}
                    placeholder="e.g., Specialized treatment or discount promotion"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Call to Action / Offer</Label>
                  <Input
                    value={vidOffer}
                    onChange={(e) => setVidOffer(e.target.value)}
                    placeholder="e.g., Book your appointment this week"
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <Button
                onClick={handleGenerateAIVideoConcept}
                disabled={isGeneratingVideo}
                className="text-xs h-9 bg-purple-600 hover:bg-purple-700 text-white font-semibold"
              >
                {isGeneratingVideo ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 mr-2 animate-spin" />
                    Generating Script &amp; Storyboard...
                  </>
                ) : (
                  <>
                    <Film className="h-3.5 w-3.5 mr-2" />
                    Generate Video Reel Storyboard
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Generated Concept Output */}
          {generatedVideoConcept && (
            <Card className="border border-purple-500/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-purple-600 dark:text-purple-400">
                  {generatedVideoConcept.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-3 bg-muted/40 rounded-lg text-xs space-y-1">
                  <p className="font-semibold text-foreground">Opening Hook (0-3s):</p>
                  <p className="text-muted-foreground italic">&ldquo;{generatedVideoConcept.hook}&rdquo;</p>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-semibold">Scene-by-Scene Visuals &amp; Narration:</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {generatedVideoConcept.scenes.map((scene) => (
                      <div key={scene.sceneNumber} className="p-3 rounded-lg border border-border bg-card text-xs space-y-1.5">
                        <span className="font-bold text-primary">Scene {scene.sceneNumber}</span>
                        <p className="text-muted-foreground">{scene.visual}</p>
                        <p className="font-medium text-foreground">&ldquo;{scene.narration}&rdquo;</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
                  <span className="font-semibold">Call to Action: {generatedVideoConcept.callToAction}</span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Preview Modal */}
      {previewModalUrl && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setPreviewModalUrl(null)}
        >
          <div className="relative max-w-3xl max-h-[90vh] rounded-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <img src={previewModalUrl} alt="Preview" className="w-full h-auto max-h-[85vh] object-contain" />
            <Button
              size="icon"
              variant="secondary"
              className="absolute top-3 right-3 rounded-full bg-black/60 text-white hover:bg-black"
              onClick={() => setPreviewModalUrl(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Gemini Caption Dialog */}
      {captionModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setCaptionModalOpen(false)}
        >
          <div
            className="bg-card border border-border p-6 rounded-2xl max-w-md w-full space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2 text-foreground">
                <Sparkles className="h-4 w-4 text-blue-600" />
                Gemini AI Caption (Google Business Profile)
              </h3>
              <button
                onClick={() => setCaptionModalOpen(false)}
                className="text-muted-foreground hover:text-foreground text-xs p-1"
              >
                ✕
              </button>
            </div>

            {captionTargetItem && (
              <div className="flex items-center gap-3 p-2 rounded-lg bg-muted/40 border border-border/50">
                <img
                  src={captionTargetItem.fileUrl}
                  alt={captionTargetItem.fileName}
                  className="w-12 h-12 rounded object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate text-foreground">{captionTargetItem.fileName}</p>
                  <p className="text-[10px] text-muted-foreground font-mono">{captionTargetItem.mediaType}</p>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-xs font-semibold">Generated Caption</Label>
              {isGeneratingCaption ? (
                <div className="py-8 text-center text-xs text-muted-foreground space-y-2">
                  <RefreshCw className="h-5 w-5 animate-spin mx-auto text-blue-600" />
                  <p>Writing SEO caption with Gemini (gemini-2.5-flash)...</p>
                </div>
              ) : (
                <Textarea
                  value={generatedCaption}
                  onChange={(e) => setGeneratedCaption(e.target.value)}
                  rows={4}
                  className="text-xs resize-none"
                  placeholder="Gemini will write a natural, SEO-optimized caption..."
                />
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleGenerateCaption()}
                disabled={isGeneratingCaption}
                className="text-xs gap-1.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isGeneratingCaption ? "animate-spin" : ""}`} />
                Regenerate
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  if (generatedCaption) {
                    navigator.clipboard.writeText(generatedCaption);
                    setCopiedCaption(true);
                    triggerNotice("Caption copied to clipboard!");
                    setTimeout(() => setCopiedCaption(false), 2000);
                  }
                }}
                disabled={!generatedCaption || isGeneratingCaption}
                className="text-xs bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
              >
                {copiedCaption ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCaption ? "Copied!" : "Copy Caption"}
              </Button>
            </div>
          </div>
        </div>
      )}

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
