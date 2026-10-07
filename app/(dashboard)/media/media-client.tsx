"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { DEMO_MEDIA, DEMO_BUSINESS } from "@/lib/demo-data";
import type { MediaItem, VideoConcept } from "@/types";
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
} from "lucide-react";
import { cn } from "@/lib/utils";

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
  const [media, setMedia] = useState<MediaItem[]>(DEMO_MEDIA);
  const [uploading, setUploading] = useState<UploadingFile[]>([]);
  const [activeTab, setActiveTab] = useState<"photos" | "ai_image" | "videos">("photos");
  const [previewModalUrl, setPreviewModalUrl] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // AI Image State
  const [imgTopic, setImgTopic] = useState("Modern luxury hair salon interior with glowing mirrors");
  const [imgStyle, setImgStyle] = useState<ImageStyle>("Luxury");
  const [imgPurpose, setImgPurpose] = useState<ImagePurpose>("Google Business");
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedImgResult, setGeneratedImgResult] = useState<{
    url: string;
    title: string;
    isDemo: boolean;
  } | null>(null);

  // AI Video Concept State
  const [vidTopic, setVidTopic] = useState("Keratin Hair Smoothing Transformation");
  const [vidOffer, setVidOffer] = useState("20% off your first treatment this month");
  const [vidDuration, setVidDuration] = useState(15);
  const [vidTone, setVidTone] = useState("Engaging & Premium");
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [generatedVideoConcept, setGeneratedVideoConcept] = useState<VideoConcept | null>(null);

  const triggerNotice = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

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

    newUploads.forEach((upload) => {
      let progress = 0;
      const interval = setInterval(() => {
        progress += 30;
        if (progress >= 100) {
          progress = 100;
          clearInterval(interval);

          setUploading((prev) =>
            prev.map((u) => (u.id === upload.id ? { ...u, progress: 100, status: "done" } : u))
          );

          const isVideo = upload.type.startsWith("video/");
          const newMedia: MediaItem = {
            id: upload.id,
            businessId: DEMO_BUSINESS.id,
            fileName: upload.name,
            fileUrl: upload.previewUrl || (isVideo
              ? "https://assets.mixkit.co/videos/preview/mixkit-hairdresser-cutting-hair-in-a-salon-41846-large.mp4"
              : "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=600"),
            mediaType: isVideo ? "VIDEO" : "PHOTO",
            mimeType: upload.type || (isVideo ? "video/mp4" : "image/jpeg"),
            sizeBytes: upload.size,
            status: "demo_published",
            isDemo: true,
            createdAt: new Date().toISOString(),
          };

          setMedia((prev) => [newMedia, ...prev]);
          triggerNotice(`${upload.name} uploaded successfully.`);
        } else {
          setUploading((prev) =>
            prev.map((u) => (u.id === upload.id ? { ...u, progress: Math.round(progress) } : u))
          );
        }
      }, 150);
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

  const handleDeleteMedia = (id: string) => {
    setMedia((prev) => prev.filter((m) => m.id !== id));
    triggerNotice("Media item deleted.");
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
          businessName: DEMO_BUSINESS.name,
          businessCategory: DEMO_BUSINESS.category,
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

  const handleSaveGeneratedImage = () => {
    if (!generatedImgResult) return;
    const newMedia: MediaItem = {
      id: `ai-img-${Date.now()}`,
      businessId: DEMO_BUSINESS.id,
      fileName: `${generatedImgResult.title}.jpg`,
      fileUrl: generatedImgResult.url,
      mediaType: "PHOTO",
      mimeType: "image/jpeg",
      sizeBytes: 450000,
      status: "demo_published",
      isDemo: generatedImgResult.isDemo,
      createdAt: new Date().toISOString(),
    };
    setMedia((prev) => [newMedia, ...prev]);
    setGeneratedImgResult(null);
    triggerNotice("AI image saved to your business media gallery.");
    setActiveTab("photos");
  };

  const handleGenerateAIVideoConcept = async () => {
    setIsGeneratingVideo(true);
    try {
      const res = await fetch("/api/ai/video-concept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: vidTopic,
          offer: vidOffer,
          durationSeconds: vidDuration,
          tone: vidTone,
          businessName: DEMO_BUSINESS.name,
          businessCategory: DEMO_BUSINESS.category,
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
    <div className="p-6 max-w-6xl mx-auto space-y-6 animate-fade-in text-foreground">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Media & AI Studio</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your Google Business photos, promotional images, and AI video reel concepts.
          </p>
        </div>
        <Badge variant="demo">Demo Mode</Badge>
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
          Images ({photos.length})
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
                  Supported formats: JPG, PNG, WEBP (Max 10MB per file)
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
            <h2 className="text-sm font-semibold mb-3">Published Photos ({photos.length})</h2>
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
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="destructive"
                      className="h-8 w-8 rounded-full"
                      onClick={() => handleDeleteMedia(item.id)}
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
                  value={`${DEMO_BUSINESS.name} (${DEMO_BUSINESS.category})`}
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

          {/* Generated Result Preview */}
          <Card className="flex flex-col justify-between">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Concept Preview</CardTitle>
                {generatedImgResult && (
                  <Badge variant="demo" className="text-[10px]">
                    AI Image Generation — Demo Preview
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col items-center justify-center p-4">
              {generatedImgResult ? (
                <div className="space-y-4 w-full">
                  <div className="relative rounded-xl overflow-hidden aspect-square border border-border shadow-md">
                    <img
                      src={generatedImgResult.url}
                      alt={generatedImgResult.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold">{generatedImgResult.title}</p>
                    <p className="text-[11px] text-muted-foreground line-clamp-2">
                      Style: {imgStyle} | Purpose: {imgPurpose}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs"
                      onClick={() => setPreviewModalUrl(generatedImgResult.url)}
                    >
                      <Eye className="h-3.5 w-3.5 mr-1" />
                      Preview
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={handleSaveGeneratedImage}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                      Save to Gallery
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs text-red-600 hover:bg-red-500/10"
                      onClick={() => setGeneratedImgResult(null)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-16 text-muted-foreground space-y-2">
                  <ImageIcon className="h-10 w-10 mx-auto opacity-30" />
                  <p className="text-xs">Enter a topic and generate an image concept to see the preview here.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: VIDEOS & AI VIDEO ASSISTANT */}
      {activeTab === "videos" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Create Video Concept Form */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Film className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  Create Video Concept (AI Reel Storyboard)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs">Video Topic *</Label>
                  <Input
                    value={vidTopic}
                    onChange={(e) => setVidTopic(e.target.value)}
                    placeholder="e.g. Bridal Hair & Makeup Trial"
                    className="h-8 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Offer / Hook</Label>
                  <Input
                    value={vidOffer}
                    onChange={(e) => setVidOffer(e.target.value)}
                    placeholder="e.g. Free consultation this weekend"
                    className="h-8 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Duration</Label>
                    <select
                      value={vidDuration}
                      onChange={(e) => setVidDuration(Number(e.target.value))}
                      className="w-full h-8 rounded-md border border-border bg-background text-foreground text-xs px-2"
                    >
                      <option value={15}>15 Seconds (Reel/TikTok)</option>
                      <option value={30}>30 Seconds (Promo)</option>
                      <option value={60}>60 Seconds (Full Overview)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Tone</Label>
                    <Input
                      value={vidTone}
                      onChange={(e) => setVidTone(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                <Button
                  onClick={handleGenerateAIVideoConcept}
                  disabled={isGeneratingVideo || !vidTopic.trim()}
                  className="w-full text-xs h-9 bg-purple-600 hover:bg-purple-700 text-white"
                >
                  {isGeneratingVideo ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 mr-2 animate-spin" />
                      Generating Storyboard...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 mr-2" />
                      Generate Video Storyboard
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Video Upload Dropzone */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Upload className="h-4 w-4 text-muted-foreground" />
                  Upload Finished Videos
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div
                  {...getRootProps()}
                  className="border-2 border-dashed rounded-xl p-6 text-center cursor-pointer hover:bg-muted/30 transition-colors"
                >
                  <input {...getInputProps()} />
                  <Video className="h-8 w-8 mx-auto mb-2 text-purple-500" />
                  <p className="text-xs font-medium">Drag & drop video files here</p>
                  <p className="text-[11px] text-muted-foreground mt-1">MP4, MOV, WEBM (Max 50MB)</p>
                </div>

                {uploading.filter((u) => u.type.startsWith("video/")).length > 0 && (
                  <div className="space-y-2">
                    {uploading
                      .filter((u) => u.type.startsWith("video/"))
                      .map((item) => (
                        <div key={item.id} className="p-2 rounded-lg border border-border text-xs">
                          <div className="flex justify-between mb-1">
                            <span className="truncate">{item.name}</span>
                            <span>{item.progress}%</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-1.5">
                            <div className="bg-purple-600 h-full rounded-full" style={{ width: `${item.progress}%` }} />
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Generated Video Concept Storyboard Display */}
          {generatedVideoConcept && (
            <Card className="border-purple-500/30 bg-purple-500/10">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                    AI Video Concept: {generatedVideoConcept.title}
                  </CardTitle>
                  <Badge variant="demo">Demo Concept</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-3 rounded-lg bg-purple-500/15 border border-purple-500/20 text-xs">
                  <span className="font-bold text-purple-900 dark:text-purple-300">Hook: </span>
                  <span className="text-purple-950 dark:text-purple-100 font-medium">&ldquo;{generatedVideoConcept.hook}&rdquo;</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {generatedVideoConcept.scenes.map((scene) => (
                    <div key={scene.sceneNumber} className="p-3 rounded-lg border border-border bg-card space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-purple-700 dark:text-purple-400">Scene {scene.sceneNumber}</span>
                        <span className="text-[10px] text-muted-foreground">~5s</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        <strong>Visual:</strong> {scene.visual}
                      </p>
                      <p className="text-xs text-foreground">
                        <strong>Narration:</strong> &ldquo;{scene.narration}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-lg border border-border bg-card text-xs space-y-1">
                  <p><strong>Call to Action:</strong> {generatedVideoConcept.callToAction}</p>
                  <p className="text-muted-foreground"><strong>Suggested Caption:</strong> {generatedVideoConcept.caption}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Uploaded Videos List */}
          {videos.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-3">Uploaded Videos ({videos.length})</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {videos.map((vid) => (
                  <div key={vid.id} className="rounded-xl border border-border bg-card p-3 space-y-2 shadow-sm">
                    <div className="relative rounded-lg overflow-hidden bg-black aspect-video flex items-center justify-center">
                      <video src={vid.fileUrl} controls className="w-full h-full object-cover" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium truncate max-w-[180px]">{vid.fileName}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-red-600 hover:bg-red-500/10"
                        onClick={() => handleDeleteMedia(vid.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Preview */}
      {previewModalUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 backdrop-blur-xs"
          onClick={() => setPreviewModalUrl(null)}
        >
          <div className="relative max-w-3xl max-h-[90vh] rounded-2xl overflow-hidden bg-black border border-white/10">
            <button
              onClick={() => setPreviewModalUrl(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-black/60 text-white hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>
            <img src={previewModalUrl} alt="Preview" className="max-w-full max-h-[85vh] object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
