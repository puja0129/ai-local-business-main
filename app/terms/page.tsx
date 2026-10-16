import { Metadata } from "next";
import Link from "next/link";
import { FileText, ArrowLeft, CheckCircle2, ShieldAlert } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service | AI Local Business Platform",
  description:
    "Terms of Service for AI Local Business Platform governing Google Business Profile and Meta WhatsApp integrations.",
};

export default function TermsOfServicePage() {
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
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-600 dark:text-blue-400 text-xs font-semibold">
            <FileText className="h-3.5 w-3.5" />
            Legal Agreement
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Terms of Service</h1>
          <p className="text-sm text-muted-foreground">
            Effective Date: January 1, 2026 • Last Updated: October 16, 2026
          </p>
        </div>

        <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-lg font-bold text-foreground">1. Acceptance of Terms</h2>
          <p>
            By accessing or using the AI Local Business Platform ("Service"), you agree to be bound by these Terms of Service and all applicable laws and regulations. If you do not agree with any of these terms, you are prohibited from using or accessing this application.
          </p>
        </section>

        <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-lg font-bold text-foreground">2. Google Review Policies Compliance</h2>
          <p>
            You agree to strictly adhere to Google Maps and Google Business Profile policies when using our Review Funnel and AI Review Reply tools:
          </p>
          <ul className="list-disc list-inside space-y-2">
            <li>
              <strong>No Review Gating:</strong> You must never restrict or selectively discourage negative reviews. All customers, regardless of star rating, must be given direct access to post their review on Google.
            </li>
            <li>
              <strong>No Auto-Posting Reviews:</strong> Reviews must always be composed and submitted by the consumer directly on Google. Our platform facilitates copying consumer-written text and opening the official Google review form.
            </li>
            <li>
              <strong>No Incentivization:</strong> You must not offer discounts, gifts, entries into contests, or payments in exchange for reviews.
            </li>
          </ul>
        </section>

        <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-lg font-bold text-foreground">3. WhatsApp Business Cloud API Usage</h2>
          <p>
            When utilizing Meta WhatsApp Cloud API features, you agree to comply with the{" "}
            <a
              href="https://www.whatsapp.com/legal/business-messaging-policy/"
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              WhatsApp Business Messaging Policy
            </a>
            :
          </p>
          <ul className="list-disc list-inside space-y-2">
            <li>
              You must only send broadcast messages to users who have explicitly provided opt-in consent to receive communications from your business.
            </li>
            <li>
              Marketing and promotional templates must be pre-approved by Meta before dispatch.
            </li>
            <li>
              You must immediately honor any opt-out request ("STOP", "unsubscribe").
            </li>
          </ul>
        </section>

        <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-lg font-bold text-foreground">4. Artificial Intelligence Disclaimers</h2>
          <p>
            AI Local Business utilizes Google Gemini and Large Language Models to assist with drafting review responses, generating local website copy, and answering customer queries via the 24/7 AI Receptionist. While we implement strict grounding rules and fact-checking safeguards, you remain ultimately responsible for reviewing communications published on behalf of your business.
          </p>
        </section>

        <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-lg font-bold text-foreground">5. Limitation of Liability</h2>
          <p>
            In no event shall AI Local Business or its developers be liable for any indirect, incidental, special, consequential, or punitive damages arising out of your use or inability to use the Service or external API outages (including Google API quota limits or Meta Graph API downtime).
          </p>
        </section>

        <footer className="pt-8 border-t border-border text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} AI Local Business Platform. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}
