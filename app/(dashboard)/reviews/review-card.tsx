"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/star-rating";
import type { Review, ReviewTone, ReplyStatus } from "@/types";
import {
  Sparkles,
  RefreshCw,
  Edit3,
  CheckCircle2,
  Send,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Clock,
  ShieldCheck,
  Check,
  Globe,
  SlidersHorizontal,
} from "lucide-react";
import { formatRelativeDate, cn } from "@/lib/utils";

interface ReviewCardProps {
  review: Review;
  businessName: string;
  businessCategory: string;
  onReplyPublished?: (reviewId: string, replyText: string) => void;
}

type ReplyStep = "idle" | "generating" | "generated" | "editing" | "approved" | "publishing" | "published";

const AVAILABLE_TONES: Array<{ value: ReviewTone; label: string; icon: string }> = [
  { value: "professional", label: "Professional", icon: "💼" },
  { value: "friendly", label: "Friendly", icon: "😊" },
  { value: "warm", label: "Warm & Caring", icon: "❤️" },
  { value: "premium", label: "Luxury / Premium", icon: "✨" },
  { value: "short", label: "Short & Punchy", icon: "⚡" },
  { value: "apologetic", label: "Apologetic & Humble", icon: "🙏" },
];

const AVAILABLE_LANGUAGES = ["English", "Spanish", "French", "German", "Hindi", "Arabic"];

export function ReviewCard({
  review,
  businessName,
  businessCategory,
  onReplyPublished,
}: ReviewCardProps) {
  const [replyStep, setReplyStep] = useState<ReplyStep>(
    review.isReplied ? "published" : "idle"
  );
  const [selectedTone, setSelectedTone] = useState<ReviewTone>(
    review.rating <= 2 ? "apologetic" : "professional"
  );
  const [selectedLanguage, setSelectedLanguage] = useState<string>("English");
  const [showToneSelector, setShowToneSelector] = useState(false);

  const [aiGeneratedReply, setAiGeneratedReply] = useState<string>(review.replyText ?? "");
  const [editedReply, setEditedReply] = useState<string>(review.replyText ?? "");
  const [isApproved, setIsApproved] = useState<boolean>(review.isReplied);
  const [isExpanded, setIsExpanded] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [historyTimeline, setHistoryTimeline] = useState<Array<{ step: string; timestamp: string }>>(
    review.isReplied
      ? [
          { step: "AI Generated", timestamp: "Prior" },
          { step: "Approved", timestamp: "Prior" },
          { step: "Published", timestamp: review.replyPublishedAt || "Done" },
        ]
      : []
  );

  const handleGenerateReply = async () => {
    setReplyStep("generating");
    setErrorMsg(null);

    try {
      const response = await fetch("/api/ai/generate-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          businessCategory,
          reviewerName: review.reviewerName,
          reviewText: review.comment,
          rating: review.rating,
          tone: selectedTone,
          language: selectedLanguage,
          reviewId: review.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate reply");
      }

      setAiGeneratedReply(data.reply);
      setEditedReply(data.reply);
      setIsDemoMode(data.isDemo);
      setReplyStep("generated");
      setIsApproved(false);
      setIsExpanded(true);

      setHistoryTimeline([
        { step: "AI Generated", timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
      setReplyStep("idle");
    }
  };

  const handleApprove = () => {
    setIsApproved(true);
    setReplyStep("approved");
    setHistoryTimeline((prev) => [
      ...prev,
      { step: "Approved", timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
    ]);
  };

  const handlePublish = async () => {
    setReplyStep("publishing");
    setErrorMsg(null);

    try {
      const response = await fetch("/api/reviews/publish-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewId: review.id,
          reviewGoogleId: review.googleReviewId,
          replyText: editedReply,
          aiGeneratedText: aiGeneratedReply,
          tone: selectedTone,
          status: "published",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to publish reply");
      }

      setReplyStep("published");
      setHistoryTimeline((prev) => [
        ...prev,
        { step: data.isDemo ? "Demo Published" : "Published", timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
      ]);
      onReplyPublished?.(review.id, editedReply);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
      setReplyStep("approved");
    }
  };

  const ratingColors: Record<number, string> = {
    5: "text-emerald-600 bg-emerald-50 border-emerald-200",
    4: "text-green-600 bg-green-50 border-green-200",
    3: "text-amber-600 bg-amber-50 border-amber-200",
    2: "text-orange-600 bg-orange-50 border-orange-200",
    1: "text-red-600 bg-red-50 border-red-200",
  };

  return (
    <Card className="overflow-hidden border border-border/80 shadow-sm transition-all hover:border-border">
      <CardContent className="p-5">
        {/* Review header */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
            <span className="text-sm font-bold text-primary">
              {review.reviewerName[0]}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm text-foreground">
                {review.reviewerName}
              </span>
              <StarRating rating={review.rating} size="sm" />
              <span
                className={cn(
                  "text-xs px-2 py-0.5 rounded-full font-semibold border",
                  ratingColors[review.rating]
                )}
              >
                {review.rating}.0 ★
              </span>
              <span className="text-xs text-muted-foreground ml-auto">
                {formatRelativeDate(review.publishedAt)}
              </span>
            </div>
            {review.isDemo && (
              <Badge variant="demo" className="mt-1 text-[10px]">
                Demo Review
              </Badge>
            )}
          </div>
        </div>

        {/* Review text */}
        <p className="mt-3 text-sm text-foreground/85 leading-relaxed bg-muted/20 p-3 rounded-lg border border-border/40">
          &ldquo;{review.comment}&rdquo;
        </p>

        {/* Published state summary */}
        {replyStep === "published" && editedReply && (
          <div className="mt-4 p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span className="text-xs font-semibold text-emerald-800">
                  {review.isDemo ? "Demo Published Reply" : "Published Google Reply"}
                </span>
              </div>
              <Badge variant="secondary" className="text-[10px] bg-emerald-100 text-emerald-700">
                Live
              </Badge>
            </div>
            <p className="text-xs text-emerald-900 leading-relaxed font-normal">
              {editedReply}
            </p>
          </div>
        )}

        {/* AI Reply Workflow Area */}
        {replyStep !== "published" && (
          <div className="mt-4 space-y-3 pt-3 border-t border-border/60">
            {errorMsg && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            {/* Tone and Language Configuration Toolbar */}
            <div className="flex items-center justify-between gap-2 flex-wrap bg-muted/40 p-2.5 rounded-lg border border-border/50">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Tone:</span>
                <select
                  value={selectedTone}
                  onChange={(e) => setSelectedTone(e.target.value as ReviewTone)}
                  className="text-xs h-7 rounded-md border border-border bg-background text-foreground px-2 py-0.5 font-medium"
                >
                  {AVAILABLE_TONES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.icon} {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="text-xs h-7 rounded-md border border-border bg-background text-foreground px-2 py-0.5"
                >
                  {AVAILABLE_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Action button if idle */}
            {replyStep === "idle" && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleGenerateReply}
                className="w-full bg-blue-500/10 hover:bg-blue-500/20 border-blue-500/30 text-blue-700 dark:text-blue-400 font-medium"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1.5 text-blue-600 dark:text-blue-400 animate-pulse" />
                Generate AI Reply ({selectedTone})
              </Button>
            )}

            {/* Generating spinner */}
            {replyStep === "generating" && (
              <div className="flex items-center justify-center gap-2 p-4 rounded-xl bg-blue-500/15 border border-blue-500/20">
                <RefreshCw className="h-4 w-4 text-blue-600 dark:text-blue-400 animate-spin" />
                <span className="text-xs font-medium text-blue-800 dark:text-blue-300">
                  Crafting human-sounding {selectedTone} response...
                </span>
              </div>
            )}

            {/* Generated & Editable Section */}
            {(replyStep === "generated" || replyStep === "editing" || replyStep === "approved" || replyStep === "publishing") && (
              <div className="space-y-3 p-4 rounded-xl bg-muted/30 border border-border/70">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-blue-500" />
                    <span className="text-xs font-semibold">AI Suggested Reply</span>
                    {isDemoMode && (
                      <Badge variant="demo" className="text-[10px]">
                        <FlaskConical className="h-2.5 w-2.5 mr-1" />
                        Demo Mode
                      </Badge>
                    )}
                    {isApproved && (
                      <Badge variant="outline" className="text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
                        <Check className="h-2.5 w-2.5 mr-1" />
                        Approved
                      </Badge>
                    )}
                  </div>
                  <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="text-muted-foreground hover:text-foreground text-xs flex items-center gap-1"
                  >
                    {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>

                {isExpanded && (
                  <>
                    <Textarea
                      value={editedReply}
                      onChange={(e) => {
                        setEditedReply(e.target.value);
                        if (isApproved) setIsApproved(false);
                      }}
                      className="text-xs min-h-[90px] leading-relaxed bg-background"
                      placeholder="Customize reply before publishing..."
                    />

                    {/* History Timeline */}
                    {historyTimeline.length > 0 && (
                      <div className="flex items-center gap-2 pt-1 pb-1 text-[11px] text-muted-foreground flex-wrap">
                        <span className="font-medium text-foreground">Timeline:</span>
                        {historyTimeline.map((item, idx) => (
                          <span key={idx} className="flex items-center gap-1">
                            <span className="px-1.5 py-0.5 rounded bg-muted font-medium text-foreground/80">
                              {item.step}
                            </span>
                            <span className="text-[10px]">({item.timestamp})</span>
                            {idx < historyTimeline.length - 1 && <span>→</span>}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2 flex-wrap pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        onClick={handleGenerateReply}
                        disabled={(replyStep as string) === "generating" || replyStep === "publishing"}
                      >
                        <RefreshCw className="h-3 w-3 mr-1" />
                        Regenerate
                      </Button>

                      {!isApproved ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs ml-auto border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
                          onClick={handleApprove}
                          disabled={!editedReply.trim()}
                        >
                          <ShieldCheck className="h-3.5 w-3.5 mr-1" />
                          Approve Reply
                        </Button>
                      ) : null}

                      <Button
                        size="sm"
                        variant="default"
                        className={cn("h-8 text-xs bg-primary text-primary-foreground font-semibold", isApproved ? "ml-auto" : "")}
                        onClick={handlePublish}
                        disabled={replyStep === "publishing" || !editedReply.trim()}
                      >
                        {replyStep === "publishing" ? (
                          <>
                            <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                            Publishing...
                          </>
                        ) : (
                          <>
                            <Send className="h-3 w-3 mr-1" />
                            {isApproved ? "Publish Reply" : "Approve & Publish"}
                          </>
                        )}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
