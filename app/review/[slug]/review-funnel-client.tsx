"use client";

import { useState, useEffect } from "react";
import {
  Star,
  Sparkles,
  Check,
  Copy,
  ExternalLink,
  ShieldCheck,
  Building2,
  MapPin,
  MessageSquare,
  AlertCircle,
  Lock,
  HeartHandshake,
  Send,
  ThumbsUp,
} from "lucide-react";

interface BusinessInfo {
  id: string;
  name: string;
  category: string;
  location: string;
  address: string;
  rating: number;
  reviewCount: number;
  slug: string;
  googlePlaceId: string;
  reviewLink: string;
  quickTags: string[];
}

interface ReviewFunnelClientProps {
  business: BusinessInfo;
  source: string;
  requestId?: string;
}

export function ReviewFunnelClient({
  business,
  source = "link",
  requestId,
}: ReviewFunnelClientProps) {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [reviewText, setReviewText] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");

  const [isImprovingAI, setIsImprovingAI] = useState<boolean>(false);
  const [aiLanguage, setAiLanguage] = useState<string | null>(null);
  const [showToast, setShowToast] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>("");
  const [currentRequestId, setCurrentRequestId] = useState<string>(requestId || "");

  // Private feedback state for 1-3 stars
  const [showPrivateModal, setShowPrivateModal] = useState<boolean>(false);
  const [privateFeedback, setPrivateFeedback] = useState<string>("");
  const [isSubmittingPrivate, setIsSubmittingPrivate] = useState<boolean>(false);
  const [privateSubmitted, setPrivateSubmitted] = useState<boolean>(false);

  // Initialize tracking on page load (status: "opened")
  useEffect(() => {
    const trackOpen = async () => {
      try {
        const res = await fetch("/api/review-funnel/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: currentRequestId || undefined,
            businessId: business.id,
            slug: business.slug,
            source,
            status: "opened",
          }),
        });
        const data = await res.json();
        if (data.request?.id && !currentRequestId) {
          setCurrentRequestId(data.request.id);
        }
      } catch (e) {
        console.warn("[Review Funnel] Open tracking notice:", e);
      }
    };
    trackOpen();
  }, [business.id, business.slug, source]);

  // Toggle quick-tag chip
  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  // Improve with AI
  const handleImproveWithAI = async () => {
    setIsImprovingAI(true);
    try {
      const res = await fetch("/api/review-funnel/improve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName: business.name,
          businessCategory: business.category,
          rating,
          tags: selectedTags,
          text: reviewText,
        }),
      });
      const data = await res.json();
      if (data.improvedText) {
        setReviewText(data.improvedText);
        setAiLanguage(data.language || "English");
        triggerToast("Review polished with AI! Feel free to edit or adjust.");
      }
    } catch (err) {
      console.error("[Review Funnel] AI improve error:", err);
      triggerToast("Could not reach AI engine. You can write your review directly.");
    } finally {
      setIsImprovingAI(false);
    }
  };

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
    }, 5000);
  };

  // Copy & Post on Google (shown for all ratings 1-5 stars)
  const handleCopyAndPostOnGoogle = async () => {
    const textToCopy =
      reviewText.trim() ||
      (selectedTags.length > 0
        ? `I had a great experience with ${business.name}. Loved their ${selectedTags.join(", ").toLowerCase()}!`
        : `Great experience with ${business.name}! Highly recommended.`);

    // 1. Copy to clipboard
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        // Fallback for older browsers
        const textArea = document.createElement("textarea");
        textArea.value = textToCopy;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
    } catch (copyErr) {
      console.warn("Clipboard write notice:", copyErr);
    }

    // 2. Show toast: "Review copied – paste it in Google and tap Post"
    triggerToast("Review copied – paste it in Google and tap Post");

    // 3. Track in ReviewRequest table / store
    try {
      fetch("/api/review-funnel/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: currentRequestId || undefined,
          businessId: business.id,
          slug: business.slug,
          customerName: customerName.trim() || null,
          phone: customerPhone.trim() || null,
          rating,
          text: textToCopy,
          source,
          status: "google_clicked",
        }),
      }).catch(() => {});
    } catch (e) {}

    // 4. Open Google review link in new tab
    const reviewUrl =
      business.reviewLink ||
      `https://search.google.com/local/writereview?placeid=${business.googlePlaceId || "ChIJ7894981048102948"}`;

    setTimeout(() => {
      window.open(reviewUrl, "_blank", "noopener,noreferrer");
    }, 400);
  };

  // Submit private feedback for 1-3 stars
  const handleSubmitPrivateFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!privateFeedback.trim() && !reviewText.trim()) return;

    setIsSubmittingPrivate(true);
    try {
      const res = await fetch("/api/review-funnel/private-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: currentRequestId || undefined,
          businessId: business.id,
          slug: business.slug,
          customerName: customerName.trim() || "Anonymous Customer",
          phone: customerPhone.trim() || null,
          rating,
          feedback: privateFeedback || reviewText,
          source,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPrivateSubmitted(true);
        triggerToast("Your feedback has been sent directly to the owner. Thank you!");
        setTimeout(() => {
          setShowPrivateModal(false);
        }, 2500);
      }
    } catch (err) {
      triggerToast("Error sending private feedback. Please try again.");
    } finally {
      setIsSubmittingPrivate(false);
    }
  };

  const currentDisplayRating = hoverRating !== null ? hoverRating : rating;

  const getRatingFeedback = (stars: number) => {
    switch (stars) {
      case 5:
        return { label: "Outstanding Experience!", emoji: "🌟", color: "text-amber-500" };
      case 4:
        return { label: "Great Service!", emoji: "👍", color: "text-emerald-500" };
      case 3:
        return { label: "Average Experience", emoji: "😐", color: "text-amber-600" };
      case 2:
        return { label: "Needs Improvement", emoji: "😕", color: "text-orange-500" };
      case 1:
        return { label: "Unsatisfactory", emoji: "😞", color: "text-rose-500" };
      default:
        return { label: "Select your rating", emoji: "✨", color: "text-muted-foreground" };
    }
  };

  const ratingInfo = getRatingFeedback(currentDisplayRating);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 text-foreground flex flex-col justify-between selection:bg-blue-500/20 selection:text-blue-600">
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-11/12 max-w-md bg-slate-900/95 dark:bg-white/95 text-white dark:text-slate-950 px-4 py-3 rounded-2xl shadow-2xl border border-white/10 dark:border-slate-800/20 flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300 backdrop-blur-md">
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <Check className="h-4 w-4" />
          </div>
          <div className="flex-1 text-xs sm:text-sm font-medium leading-snug">
            {toastMessage}
          </div>
          <button
            onClick={() => setShowToast(false)}
            className="text-xs opacity-60 hover:opacity-100 p-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Container */}
      <div className="w-full max-w-lg mx-auto px-4 py-6 sm:py-10 space-y-5">
        {/* Business Branding Card */}
        <div className="bg-card/90 dark:bg-card/70 backdrop-blur-md border border-border/80 rounded-3xl p-6 shadow-sm text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500" />

          {/* Business Logo / Avatar */}
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-2xl sm:text-3xl shadow-lg shadow-blue-500/20 mb-3 border-2 border-white/20">
            {business.name ? business.name.slice(0, 2).toUpperCase() : "RK"}
          </div>

          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {business.name}
          </h1>

          <div className="flex items-center justify-center gap-2 mt-1 flex-wrap">
            <span className="text-xs font-medium text-muted-foreground bg-muted/60 px-2.5 py-0.5 rounded-full">
              {business.category}
            </span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" />
              Verified on Google
            </span>
          </div>

          {business.location && (
            <p className="text-xs text-muted-foreground mt-2 flex items-center justify-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-500" />
              {business.location}
            </p>
          )}

          {/* Current Google Rating Showcase */}
          <div className="mt-3 pt-3 border-t border-border/60 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-0.5 text-amber-500">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              ))}
            </div>
            <span className="font-semibold text-foreground">
              {business.rating ? business.rating.toFixed(1) : "4.9"}
            </span>
            <span>•</span>
            <span>{business.reviewCount || 28} Google Reviews</span>
          </div>
        </div>

        {/* Review Submission Card */}
        <div className="bg-card/90 dark:bg-card/70 backdrop-blur-md border border-border/80 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
          {/* Section Heading */}
          <div className="text-center space-y-1">
            <h2 className="text-lg font-bold">How was your experience?</h2>
            <p className="text-xs text-muted-foreground">
              Tap the stars below to rate {business.name}
            </p>
          </div>

          {/* 1-5 Star Selector (Large, touch-friendly) */}
          <div className="flex flex-col items-center justify-center gap-2">
            <div className="flex items-center justify-center gap-2 sm:gap-3 py-1">
              {[1, 2, 3, 4, 5].map((starIndex) => {
                const isActive = starIndex <= currentDisplayRating;
                return (
                  <button
                    key={starIndex}
                    type="button"
                    onClick={() => setRating(starIndex)}
                    onMouseEnter={() => setHoverRating(starIndex)}
                    onMouseLeave={() => setHoverRating(null)}
                    aria-label={`${starIndex} star rating`}
                    className="p-1 sm:p-2 rounded-2xl transition-all duration-200 transform hover:scale-125 active:scale-95 focus:outline-hidden"
                  >
                    <Star
                      className={`h-8 w-8 sm:h-10 sm:w-10 transition-colors ${
                        isActive
                          ? "fill-amber-400 text-amber-400 drop-shadow-[0_2px_10px_rgba(251,191,36,0.4)]"
                          : "text-muted-foreground/30 hover:text-muted-foreground/60"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Dynamic Star Rating Label */}
            <div className="h-6 flex items-center justify-center">
              <span
                className={`text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all animate-in fade-in duration-200 ${ratingInfo.color}`}
              >
                <span>{ratingInfo.emoji}</span>
                <span>{ratingInfo.label}</span>
              </span>
            </div>
          </div>

          {/* Quick-tag Chips */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-muted-foreground block">
              What did you like the most? (Tap tags)
            </label>
            <div className="flex flex-wrap gap-2">
              {business.quickTags.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all duration-200 flex items-center gap-1.5 border active:scale-95 ${
                      isSelected
                        ? "bg-blue-600 text-white border-blue-600 shadow-xs shadow-blue-500/30"
                        : "bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground border-border/70"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3 stroke-[2.5]" />}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Customer Info (Optional name/phone) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                Your Name (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Ramesh Patel"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-border/80 bg-background focus:ring-2 focus:ring-blue-500/40 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                Your Phone (Optional)
              </label>
              <input
                type="tel"
                placeholder="e.g. 98250 12345"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-border/80 bg-background focus:ring-2 focus:ring-blue-500/40 focus:outline-hidden"
              />
            </div>
          </div>

          {/* "What did you like?" Text Area */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-muted-foreground">
                Your Review Text
              </label>
              {aiLanguage && (
                <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20">
                  Language: {aiLanguage}
                </span>
              )}
            </div>

            <textarea
              rows={4}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Tell us what you liked, your experience with the staff, or services provided... (English, Hindi, or Gujarati supported)"
              className="w-full text-xs sm:text-sm p-3.5 rounded-2xl border border-border/80 bg-background focus:ring-2 focus:ring-blue-500/40 focus:outline-hidden leading-relaxed resize-none"
            />

            {/* "Improve with AI" Button */}
            <div className="flex items-center justify-between pt-1">
              <p className="text-[11px] text-muted-foreground">
                Want a well-written review?
              </p>
              <button
                type="button"
                onClick={handleImproveWithAI}
                disabled={isImprovingAI}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-xs shadow-indigo-500/20 transition-all active:scale-95 disabled:opacity-50"
              >
                <Sparkles className={`h-3.5 w-3.5 ${isImprovingAI ? "animate-spin" : ""}`} />
                {isImprovingAI ? "Improving..." : "Improve with AI"}
              </button>
            </div>
          </div>

          {/* Action Buttons Section */}
          <div className="pt-2 space-y-3">
            {/* "Copy & Post on Google" Button - Visible for ALL 1-5 ratings */}
            <button
              type="button"
              onClick={handleCopyAndPostOnGoogle}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm sm:text-base shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition-all transform active:scale-98"
            >
              {/* Google colored G badge */}
              <div className="w-5 h-5 rounded-full bg-white flex items-center justify-center shrink-0">
                <span className="text-[11px] font-black text-blue-600">G</span>
              </div>
              <span>Copy & Post on Google</span>
              <ExternalLink className="h-4 w-4 ml-1 opacity-80" />
            </button>

            {/* 1-3 Stars Optional "Tell the owner privately" Button */}
            {rating <= 3 && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowPrivateModal(true)}
                  className="w-full py-2.5 px-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all"
                >
                  <HeartHandshake className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <span>Tell the owner privately (Optional)</span>
                </button>
                <p className="text-[10px] text-center text-muted-foreground mt-1.5">
                  Notice: The Google button remains open and accessible for all ratings according to Google Review Policy.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Google Policy Assurance Note */}
        <div className="text-center space-y-1 py-2">
          <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1">
            <Lock className="h-3 w-3 text-emerald-500" />
            <span>Strictly follows Google Review Policies: No gating • No incentives</span>
          </p>
          <p className="text-[10px] text-muted-foreground/70">
            Powered by AI Local Business Platform
          </p>
        </div>
      </div>

      {/* Private Feedback Modal for 1-3 Stars */}
      {showPrivateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-600 flex items-center justify-center">
                  <HeartHandshake className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Direct Message to Owner</h3>
                  <p className="text-xs text-muted-foreground">
                    Private feedback for {business.name} management
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPrivateModal(false)}
                className="text-xs font-bold text-muted-foreground hover:text-foreground p-1"
              >
                ✕
              </button>
            </div>

            {privateSubmitted ? (
              <div className="py-8 text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center mx-auto">
                  <Check className="h-6 w-6 stroke-[3]" />
                </div>
                <h4 className="text-sm font-bold text-foreground">Message Sent Privately!</h4>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  Thank you for helping us improve. Management has been notified and will review your comments directly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitPrivateFeedback} className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  We are truly sorry your experience did not meet expectations. Please let the owner know what happened so they can personally address it:
                </p>

                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">
                    Your Confidential Feedback
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={privateFeedback || reviewText}
                    onChange={(e) => setPrivateFeedback(e.target.value)}
                    placeholder="Describe what went wrong or how we can make this right..."
                    className="w-full text-xs p-3 rounded-2xl border border-border bg-background focus:ring-2 focus:ring-amber-500/40 focus:outline-hidden resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowPrivateModal(false)}
                    className="text-xs px-3 py-2 rounded-xl text-muted-foreground hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingPrivate}
                    className="text-xs px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold flex items-center gap-1.5 shadow-xs shadow-amber-500/30 disabled:opacity-50"
                  >
                    <Send className="h-3 w-3" />
                    {isSubmittingPrivate ? "Sending..." : "Send to Owner"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
