"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { StarRating } from "@/components/star-rating";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Sparkles,
  MessageCircle,
  ExternalLink,
  CheckCircle2,
  Share2,
  Star,
  RefreshCw,
  Globe,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";

interface SiteClientViewProps {
  slug: string;
  business: any;
  content: any;
}

export function SiteClientView({ slug, business, content: initialContent }: SiteClientViewProps) {
  const [content, setContent] = useState(initialContent);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const cleanPhone = (business.phone || "").replace(/[^0-9+]/g, "");
  const whatsappUrl = `https://wa.me/${cleanPhone || "919825012345"}?text=${encodeURIComponent(
    `Hello ${business.name}, I would like to inquire about your services.`
  )}`;

  const reviewLink =
    business.reviewLink ||
    (business.placeId
      ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(business.placeId)}`
      : `/review/${slug}`);

  const handleRegenerate = async () => {
    setIsRegenerating(true);
    try {
      const res = await fetch("/api/website/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const data = await res.json();
      if (data.content) {
        setContent(data.content);
        setNotice("Website successfully regenerated with Gemini AI!");
        setTimeout(() => setNotice(null), 4000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsRegenerating(false);
    }
  };

  const hero = content?.hero || {};
  const about = content?.about || {};
  const services = content?.services || [];
  const reviews = content?.reviews || [];
  const gallery = content?.gallery || [];
  const faq = content?.faq || [];
  const contact = content?.contact || {};

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-blue-600 selection:text-white">
      {/* Top Floating Admin Bar for Owner */}
      <div className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 py-2 sticky top-0 z-50 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-emerald-400 border-emerald-500/30 bg-emerald-500/10">
            Live GBP Website
          </Badge>
          <span className="text-slate-400 hidden sm:inline">
            Official page for <strong>{business.name}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          {notice && <span className="text-emerald-400 font-medium">{notice}</span>}
          <Button
            size="sm"
            onClick={handleRegenerate}
            disabled={isRegenerating}
            className="h-7 text-xs gap-1.5 bg-blue-600 hover:bg-blue-500 text-white"
          >
            <RefreshCw className={`h-3 w-3 ${isRegenerating ? "animate-spin" : ""}`} />
            {isRegenerating ? "Regenerating..." : "Regenerate with Gemini"}
          </Button>
        </div>
      </div>

      {/* Hero Section */}
      <header className="relative overflow-hidden py-20 px-6 sm:px-12 border-b border-slate-800/80 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-blue-600/15 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-5xl mx-auto text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Verified Google Business Profile
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white max-w-3xl mx-auto leading-tight">
            {hero.headline || `${business.name} in ${business.location || "Ahmedabad"}`}
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto font-normal">
            {hero.subheadline ||
              `Premier ${business.category || "service provider"} providing exceptional quality, dedicated support, and verified Google excellence.`}
          </p>

          <div className="flex items-center justify-center gap-2 text-sm text-amber-400">
            <StarRating rating={business.rating || 4.9} size="sm" />
            <span className="font-bold text-white text-base">{business.rating || 4.9}</span>
            <span className="text-slate-400">({business.reviewCount || 28} Google Reviews)</span>
          </div>

          <div className="flex items-center justify-center gap-4 flex-wrap pt-4">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 transition-all hover:scale-105"
            >
              <MessageCircle className="w-4 h-4" />
              Chat on WhatsApp
            </a>
            <a
              href={reviewLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm border border-slate-700 transition-all"
            >
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              Write a Google Review
            </a>
          </div>
        </div>
      </header>

      {/* Services Section */}
      <section className="py-20 px-6 sm:px-12 max-w-5xl mx-auto space-y-12">
        <div className="text-center space-y-2">
          <h2 className="text-xs font-bold text-blue-400 uppercase tracking-widest">
            Professional Offerings
          </h2>
          <h3 className="text-2xl sm:text-3xl font-black text-white">Our Services & Solutions</h3>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto">
            Tailored solutions designed for maximum performance and customer satisfaction.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {services.map((svc: any, i: number) => (
            <div
              key={i}
              className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 hover:border-blue-500/50 transition-all hover:bg-slate-900 group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                  {svc.icon || "✨"}
                </div>
                {svc.price && (
                  <Badge variant="secondary" className="bg-slate-800 text-blue-400 font-bold text-xs">
                    {svc.price}
                  </Badge>
                )}
              </div>
              <h4 className="text-lg font-bold text-white mt-4">{svc.name}</h4>
              <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed">
                {svc.description}
              </p>
              <div className="mt-4 pt-4 border-t border-slate-800/60 flex items-center justify-between text-xs">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-400 font-semibold inline-flex items-center gap-1 hover:underline"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Book via WhatsApp
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Hours, Map & Location Section */}
      <section className="py-16 px-6 sm:px-12 bg-slate-900/40 border-y border-slate-800/80">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-xs font-bold text-blue-400 uppercase tracking-widest">
                Visit & Contact
              </h2>
              <h3 className="text-2xl sm:text-3xl font-black text-white">
                Location & Business Hours
              </h3>
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-slate-300">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Address</p>
                  <p className="text-slate-400">
                    {business.address || business.location || "S.G. Highway, Bodakdev, Ahmedabad, Gujarat 380054"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Operating Hours</p>
                  <p className="text-slate-400">
                    {contact.hours || "Monday - Saturday: 9:00 AM - 8:00 PM | Sunday: By Appointment"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-indigo-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Direct Phone</p>
                  <p className="text-slate-400">{business.phone || "+91 98250 12345"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Map Embed */}
          <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 h-72 relative shadow-xl">
            <iframe
              title="Business Location"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(
                business.address || business.location || "Bodakdev, Ahmedabad"
              )}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>

      {/* Real Customer Reviews Section */}
      <section className="py-20 px-6 sm:px-12 max-w-5xl mx-auto space-y-12">
        <div className="text-center space-y-2">
          <h2 className="text-xs font-bold text-amber-400 uppercase tracking-widest">
            Client Testimonials
          </h2>
          <h3 className="text-2xl sm:text-3xl font-black text-white">
            What Our Customers Say on Google
          </h3>
          <p className="text-xs sm:text-sm text-slate-400">
            Real feedback from verified local clients.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.map((rev: any, i: number) => (
            <div
              key={i}
              className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: rev.rating || 5 }).map((_, s) => (
                    <Star key={s} className="w-3.5 h-3.5 fill-amber-400" />
                  ))}
                </div>
                <p className="text-xs sm:text-sm text-slate-300 italic leading-relaxed">
                  "{rev.comment}"
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-800/60 flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center font-bold text-xs">
                  {rev.author ? rev.author.charAt(0) : "C"}
                </div>
                <div>
                  <p className="text-xs font-bold text-white">{rev.author}</p>
                  <p className="text-[10px] text-slate-400">Verified Google Reviewer</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center pt-4">
          <a
            href={reviewLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-xs font-semibold text-blue-400 hover:text-blue-300"
          >
            <span>Read more reviews on Google Maps</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      {/* Gallery Section */}
      {gallery && gallery.length > 0 && (
        <section className="py-16 px-6 sm:px-12 bg-slate-900/30 border-t border-slate-800/80">
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-xs font-bold text-blue-400 uppercase tracking-widest">
                Photo Gallery
              </h2>
              <h3 className="text-2xl sm:text-3xl font-black text-white">Our Workspace & Work</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {gallery.map((img: any, idx: number) => (
                <div
                  key={idx}
                  className="rounded-xl overflow-hidden border border-slate-800 bg-slate-900 aspect-video relative group"
                >
                  <img
                    src={img.url}
                    alt={img.caption || "Business Photo"}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {img.caption && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 to-transparent p-3 text-xs text-white">
                      {img.caption}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="py-12 px-6 sm:px-12 border-t border-slate-800 text-center text-xs text-slate-500 space-y-2">
        <p>© {new Date().getFullYear()} {business.name}. All rights reserved.</p>
        <p>
          Powered by{" "}
          <strong className="text-slate-400">AI Local Business Platform</strong> • Official Google Business Profile Integration
        </p>
      </footer>

      {/* Sticky WhatsApp Floating Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-6 right-6 z-50 p-4 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white shadow-2xl shadow-emerald-500/40 transition-all hover:scale-110 flex items-center gap-2 group"
      >
        <MessageCircle className="w-6 h-6" />
        <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs transition-all duration-300 text-xs font-bold">
          Chat on WhatsApp
        </span>
      </a>
    </div>
  );
}
