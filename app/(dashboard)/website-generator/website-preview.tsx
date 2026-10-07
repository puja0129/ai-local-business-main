"use client";

import type { WebsiteSection } from "@/types";
import { Button } from "@/components/ui/button";
import { StarRating } from "@/components/star-rating";
import { Badge } from "@/components/ui/badge";
import {
  Phone,
  Mail,
  MapPin,
  Calendar,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface WebsitePreviewProps {
  content: WebsiteSection | null;
  businessName: string;
  brandColor: string;
  viewport: "desktop" | "tablet" | "mobile";
  isEditing?: boolean;
  onContentChange?: (content: WebsiteSection) => void;
}

export function WebsitePreview({
  content,
  businessName,
  brandColor,
  viewport,
  isEditing = false,
  onContentChange,
}: WebsitePreviewProps) {
  if (!content) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground w-full">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-3">
          <Sparkles className="h-6 w-6 text-primary" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">No Website Generated Yet</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm">
          Fill in your business information on the left and click &ldquo;Generate Website&rdquo; to create a high-converting website.
        </p>
      </div>
    );
  }

  const widthClass =
    viewport === "desktop" ? "w-full max-w-[1000px]" : viewport === "tablet" ? "w-[768px]" : "w-[375px]";

  const updateSection = (section: keyof WebsiteSection, key: string, value: string) => {
    if (!onContentChange) return;
    const updated = {
      ...content,
      [section]: {
        ...(content[section] as any),
        [key]: value,
      },
    };
    onContentChange(updated);
  };

  return (
    <div
      className={cn(
        "bg-card text-card-foreground rounded-xl shadow-xl overflow-hidden border border-border transition-all duration-300 flex flex-col font-sans",
        widthClass
      )}
    >
      {/* Top Navbar */}
      <header className="border-b border-border px-6 py-4 flex items-center justify-between sticky top-0 bg-card/95 backdrop-blur-sm z-10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-xs">
            {businessName[0]}
          </div>
          <span className="font-bold text-sm tracking-tight">{businessName}</span>
        </div>
        <div className="hidden sm:flex items-center gap-4 text-xs font-medium text-muted-foreground">
          <a href="#about" className="hover:text-foreground">About</a>
          <a href="#services" className="hover:text-foreground">Services</a>
          <a href="#reviews" className="hover:text-foreground">Reviews</a>
          <a href="#faq" className="hover:text-foreground">FAQ</a>
          <a href="#contact" className="hover:text-foreground">Contact</a>
        </div>
        <Button
          size="sm"
          className="h-8 text-xs font-semibold text-white"
          style={{ backgroundColor: brandColor }}
        >
          {content.hero.ctaPrimary || "Book Now"}
        </Button>
      </header>

      {/* Hero Section */}
      <section
        className="py-16 px-6 text-center text-white relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${brandColor} 0%, #0f172a 100%)`,
        }}
      >
        <div className="max-w-2xl mx-auto space-y-4">
          <Badge className="bg-white/20 hover:bg-white/30 text-white border-transparent text-xs">
            ✨ Welcome to {businessName}
          </Badge>
          {isEditing ? (
            <input
              type="text"
              value={content.hero.headline}
              onChange={(e) => updateSection("hero", "headline", e.target.value)}
              className="w-full text-center bg-white/10 text-white font-extrabold text-2xl sm:text-3xl rounded-lg p-1"
            />
          ) : (
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {content.hero.headline}
            </h1>
          )}

          {isEditing ? (
            <textarea
              value={content.hero.subheadline}
              onChange={(e) => updateSection("hero", "subheadline", e.target.value)}
              rows={2}
              className="w-full text-center bg-white/10 text-white/90 text-sm rounded-lg p-1"
            />
          ) : (
            <p className="text-sm sm:text-base text-white/85 leading-relaxed">
              {content.hero.subheadline}
            </p>
          )}

          <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
            <Button size="sm" className="bg-white text-slate-950 hover:bg-white/90 font-bold text-xs h-9 px-4">
              {content.hero.ctaPrimary || "Book Appointment"}
            </Button>
            <Button size="sm" variant="outline" className="border-white/40 text-white hover:bg-white/10 text-xs h-9 px-4">
              {content.hero.ctaSecondary || "Explore Services"}
            </Button>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-12 px-6 bg-muted/30 border-b border-border">
        <div className="max-w-3xl mx-auto space-y-4 text-center">
          <h2 className="text-xl font-bold text-foreground">{content.about.title}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {content.about.body}
          </p>

          {content.about.highlights && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4">
              {content.about.highlights.map((h, i) => (
                <div key={i} className="p-3 rounded-xl bg-card border border-border flex items-center gap-2 text-xs font-semibold justify-center shadow-xs">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  <span>{h}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-12 px-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-bold">Featured Treatments & Services</h2>
            <p className="text-xs text-muted-foreground">Expert salon care tailored to your beauty goals.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {content.services.map((s, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-border bg-card hover:border-primary/50 transition-colors shadow-xs space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="text-2xl">{s.icon || "✨"}</div>
                  <h3 className="font-bold text-sm text-foreground">{s.name}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{s.description}</p>
                </div>
                {s.price && (
                  <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs font-bold text-primary">
                    <span>{s.price}</span>
                    <span className="text-[10px] font-normal text-muted-foreground">Bookable</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews Section */}
      {content.reviews && content.reviews.length > 0 && (
        <section id="reviews" className="py-12 px-6 bg-muted/30 border-t border-b border-border">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="text-center space-y-1">
              <h2 className="text-xl font-bold">Customer Testimonials</h2>
              <p className="text-xs text-muted-foreground">Rated 4.7/5 on Google Reviews</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {content.reviews.map((rev, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-card border border-border shadow-xs space-y-2">
                  <StarRating rating={rev.rating as any || 5} size="sm" />
                  <p className="text-xs text-foreground/85 leading-relaxed italic">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                  <p className="text-xs font-bold text-foreground pt-1">— {rev.author}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ Section */}
      <section id="faq" className="py-12 px-6">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-bold">Frequently Asked Questions</h2>
            <p className="text-xs text-muted-foreground">Everything you need to know before your visit.</p>
          </div>

          <div className="space-y-3">
            {content.faq.map((item, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-border bg-card shadow-xs space-y-1.5">
                <h4 className="text-xs font-bold text-foreground">{item.question}</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer / Contact */}
      <footer id="contact" className="py-8 px-6 bg-slate-900 text-white text-xs border-t border-slate-800">
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="space-y-1.5">
            <p className="font-bold text-sm">{businessName}</p>
            <p className="text-slate-400">{content.contact?.address || "London, UK"}</p>
          </div>
          <div className="space-y-1.5">
            <p className="font-semibold text-slate-300">Contact</p>
            <p className="text-slate-400">{content.contact?.phone || "+44 20 7946 0958"}</p>
            <p className="text-slate-400">{content.contact?.email || "hello@abcsalon.demo"}</p>
          </div>
          <div className="space-y-1.5">
            <p className="font-semibold text-slate-300">Hours</p>
            <p className="text-slate-400">{content.contact?.hours || "Mon-Sat: 9am - 7pm"}</p>
          </div>
        </div>
        <div className="mt-8 pt-4 border-t border-slate-800 text-center text-slate-500 text-[11px]">
          © {new Date().getFullYear()} {businessName}. All rights reserved. Powered by AI Local Business.
        </div>
      </footer>
    </div>
  );
}
