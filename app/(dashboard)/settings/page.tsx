import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="p-6 max-w-3xl mx-auto animate-fade-in text-foreground">
      <h1 className="text-2xl font-bold tracking-tight mb-1">Settings</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Manage your Google connection, WhatsApp integrations, and business profile.
      </p>

      <div className="space-y-6">
        {/* Google Connection */}
        <div className="border border-border bg-card rounded-xl p-5 shadow-xs">
          <h2 className="font-semibold mb-1">Google Connection</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Connect your Google account to enable real Google Business Profile API access.
          </p>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 border border-border/60">
            <div className="w-2 h-2 rounded-full bg-amber-500" />
            <div className="flex-1">
              <p className="text-sm font-medium">Not connected (Demo Mode)</p>
              <p className="text-xs text-muted-foreground">
                Configure AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET in .env.local to enable real Google OAuth.
              </p>
            </div>
          </div>
        </div>

        {/* Business Profile */}
        <div className="border border-border bg-card rounded-xl p-5 shadow-xs">
          <h2 className="font-semibold mb-1">Business Profile</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Your current connected business profile.
          </p>
          <div className="space-y-3">
            {[
              { label: "Business Name", value: "ABC Salon" },
              { label: "Category", value: "Beauty Salon" },
              { label: "Location", value: "London, UK" },
              { label: "Phone", value: "+44 20 7946 0958" },
              { label: "Email", value: "hello@abcsalon.demo" },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <span className="text-sm text-muted-foreground">{item.label}</span>
                <span className="text-sm font-medium">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* API Configuration */}
        <div className="border border-border bg-card rounded-xl p-5 shadow-xs">
          <h2 className="font-semibold mb-1">API Configuration Status</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Configure these in your .env.local file.
          </p>
          <div className="space-y-2">
            {[
              { name: "Google OAuth", key: "AUTH_GOOGLE_ID", status: "not-configured" },
              { name: "OpenAI (GPT-4o & DALL-E)", key: "OPENAI_API_KEY", status: "not-configured" },
              { name: "Supabase (Database & Storage)", key: "NEXT_PUBLIC_SUPABASE_URL", status: "not-configured" },
              { name: "WhatsApp Cloud API", key: "WHATSAPP_ACCESS_TOKEN", status: "not-configured" },
              { name: "Demo Mode", key: "DEMO_MODE=true", status: "active" },
            ].map((item) => (
              <div key={item.name} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 border border-border/50">
                <div>
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-[11px] text-muted-foreground font-mono">{item.key}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  item.status === "active"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                    : "bg-muted text-muted-foreground"
                }`}>
                  {item.status === "active" ? "Active" : "Not configured"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Review Reply Consent & Automations */}
        <div className="border border-border bg-card rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-semibold">GBP Automations & Safety Approval Rules</h2>
            <Link
              href="/automations"
              className="text-xs text-primary hover:underline font-semibold flex items-center gap-1"
            >
              Open Automations Hub
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            Custom rules automate 5-star review responses, scheduled weekly GBP posts, and WhatsApp review booster loops. All critical feedback (≤ 2 stars) is automatically placed in your Human Approval Queue for owner review before publishing.
          </p>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/20">
              <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                5-Star Auto-Pilot: Active
              </p>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/20">
              <div className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Negative Review Human Approval: Active
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
