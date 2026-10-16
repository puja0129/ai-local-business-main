import { Metadata } from "next";
import Link from "next/link";
import { Shield, ArrowLeft, Lock, Eye, Server, RefreshCw } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | AI Local Business Platform",
  description:
    "Privacy Policy for AI Local Business Platform, detailing compliance with Google API User Data Policy and Meta Platform Terms.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground py-16 px-6 sm:px-12">
      <div className="max-w-4xl mx-auto space-y-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>

        <div className="space-y-3 border-b border-border pb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
            <Shield className="h-3.5 w-3.5" />
            Google & Meta Verified Compliance
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">
            Effective Date: January 1, 2026 • Last Updated: October 16, 2026
          </p>
        </div>

        <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            1. Introduction & Overview
          </h2>
          <p>
            AI Local Business ("we", "our", or "us") provides local businesses with AI-powered automation tools for managing Google Business Profiles, customer review funnels, local search rankings, and WhatsApp Cloud messaging. We are committed to safeguarding your information and respecting your privacy rights.
          </p>
        </section>

        <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            2. Google API Limited Use Disclosure
          </h2>
          <p>
            AI Local Business's use and transfer of information received from Google APIs to any other app will adhere to the{" "}
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline font-medium"
            >
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements.
          </p>
          <div className="p-4 rounded-xl bg-card border border-border space-y-2 text-xs">
            <p className="font-semibold text-foreground">Our specific Google scopes include:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>
                <code className="bg-muted px-1 py-0.5 rounded">https://www.googleapis.com/auth/business.manage</code>: Used exclusively to retrieve your business locations, list and reply to customer reviews upon your authorization, publish promotional posts, and optimize listing attributes.
              </li>
              <li>
                <code className="bg-muted px-1 py-0.5 rounded">openid</code>, <code className="bg-muted px-1 py-0.5 rounded">email</code>, <code className="bg-muted px-1 py-0.5 rounded">profile</code>: Used to securely authenticate business owners.
              </li>
            </ul>
            <p className="pt-2">
              We never sell your Google user data, and we do not use your data for advertising targeting or training generalized third-party machine learning models.
            </p>
          </div>
        </section>

        <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            3. Meta WhatsApp Cloud API Data Practices
          </h2>
          <p>
            When you connect your WhatsApp Business Account (WABA) via Meta Graph API v21.0 or Embedded Signup:
          </p>
          <ul className="list-disc list-inside space-y-2">
            <li>
              Customer phone numbers and messages are processed exclusively to provide 24/7 automated receptionist assistance, appointment confirmations, and review invitations.
            </li>
            <li>
              All webhook signatures are validated with HMAC-SHA256 (<code className="bg-muted px-1 py-0.5 rounded">X-Hub-Signature-256</code>) to ensure authenticity.
            </li>
            <li>
              Broadcast campaigns are strictly restricted to opted-in contacts adhering to Meta WhatsApp Business Messaging Policies.
            </li>
          </ul>
        </section>

        <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            4. Token Encryption & Security
          </h2>
          <p>
            OAuth refresh tokens and Meta System User access tokens are encrypted at rest using industry-standard <strong>AES-256-GCM</strong> encryption with 96-bit initialization vectors before storage in our PostgreSQL database. Secrets are never exposed to browser client bundles.
          </p>
        </section>

        <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            5. Data Retention & Deletion
          </h2>
          <p>
            You can revoke access to your Google Account at any time via{" "}
            <a
              href="https://myaccount.google.com/permissions"
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              Google Security Settings
            </a>
            . To request complete deletion of your account and associated business data, contact us at <strong>privacy@ailocalbusiness.com</strong> or delete your business profile in Settings.
          </p>
        </section>

        <footer className="pt-8 border-t border-border text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} AI Local Business Platform. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}
