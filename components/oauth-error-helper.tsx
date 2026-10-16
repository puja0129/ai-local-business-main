"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Copy, ExternalLink, HelpCircle, ShieldAlert, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";

interface OAuthErrorHelperProps {
  emailAttempted?: string;
  defaultExpanded?: boolean;
}

export function OAuthErrorHelper({ emailAttempted = "your-email@gmail.com", defaultExpanded = false }: OAuthErrorHelperProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [copied, setCopied] = useState(false);

  const redirectUri = typeof window !== "undefined"
    ? `${window.location.origin}/api/auth/callback/google`
    : "http://localhost:3000/api/auth/callback/google";

  const handleCopyUri = () => {
    navigator.clipboard.writeText(redirectUri);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="w-full rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs space-y-3 animate-fade-in shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="font-semibold text-amber-900 dark:text-amber-200 text-sm">
              Fix Google OAuth "Error 403: access_denied" (Project 163104368363)
            </h4>
            <p className="text-amber-800/80 dark:text-amber-300/80 text-xs mt-0.5 leading-relaxed">
              If Google displays <span className="font-medium">"Access blocked: WhatsApp SaaS has not completed the Google verification process"</span> (Project 163...), your Google Cloud OAuth app is in <strong>Testing mode</strong>. Add your Gmail as a Test User or click Publish App in Google Cloud Console.
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-amber-800 dark:text-amber-300 hover:bg-amber-500/10 h-7 px-2 text-xs flex items-center gap-1"
        >
          {isExpanded ? (
            <>Hide Guide <ChevronUp className="h-3.5 w-3.5" /></>
          ) : (
            <>Fix Guide <ChevronDown className="h-3.5 w-3.5" /></>
          )}
        </Button>
      </div>

      {isExpanded && (
        <div className="space-y-4 pt-2 border-t border-amber-500/20 text-muted-foreground">
          {/* Quick Fix Steps */}
          <div className="bg-background/80 rounded-lg p-3 border border-border space-y-2">
            <h5 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <span className="w-4 h-4 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold">1</span>
              Immediate Fix (Add Test User in 60 Seconds):
            </h5>
            <ol className="list-decimal list-inside space-y-1.5 pl-1 text-[11px] leading-relaxed">
              <li>
                Open the Google Cloud Console:{" "}
                <a
                  href="https://console.cloud.google.com/apis/credentials/consent"
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary font-medium hover:underline inline-flex items-center gap-0.5"
                >
                  OAuth Consent Screen <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>Ensure project <strong>elated-graph-511805-b7</strong> (Client ID <code className="bg-muted px-1 py-0.5 rounded text-[10px]">882139773138...</code>) is selected.</li>
              <li>Scroll down to the <strong>Test users</strong> section.</li>
              <li>Click <strong>+ ADD USERS</strong>.</li>
              <li>
                Enter your Gmail address:{" "}
                <strong className="text-foreground">{emailAttempted}</strong>
              </li>
              <li>Click <strong>SAVE</strong>.</li>
              <li>Return to this page and click <strong>Connect Google Account</strong> again!</li>
            </ol>
          </div>

          {/* Callback URL Check */}
          <div className="bg-background/80 rounded-lg p-3 border border-border space-y-2">
            <h5 className="font-semibold text-foreground flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold">2</span>
                Verify Authorized Redirect URI:
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyUri}
                className="h-6 text-[10px] px-2 flex items-center gap-1"
              >
                {copied ? <CheckCircle2 className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                {copied ? "Copied" : "Copy URI"}
              </Button>
            </h5>
            <p className="text-[11px]">
              In Google Cloud Console &rarr; <strong>Credentials</strong> &rarr; Click your Web Client ID &rarr; under <strong>Authorized redirect URIs</strong>, ensure this exact URL is added:
            </p>
            <code className="block bg-muted/70 p-1.5 rounded font-mono text-[10px] text-foreground break-all">
              {redirectUri}
            </code>
          </div>

          {/* Production Verification Guide */}
          <div className="bg-background/80 rounded-lg p-3 border border-border space-y-2">
            <h5 className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
              <span className="w-4 h-4 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold">3</span>
              Production Launch (Allow Public Users Without Adding As Test Users):
            </h5>
            <p className="text-[11px] leading-relaxed">
              To allow clients to sign in without adding them manually to Test Users:
            </p>
            <ul className="list-disc list-inside space-y-1 text-[11px] pl-1">
              <li>Click <strong>PUBLISH APP</strong> on the OAuth consent screen.</li>
              <li>Complete <strong>Google App Verification</strong> for scope: <code className="bg-muted px-1 py-0.5 rounded text-[10px]">https://www.googleapis.com/auth/business.manage</code>.</li>
              <li>Google requires: A verified domain in Google Search Console, public Privacy Policy URL, Terms of Service, and a 1-minute YouTube demo video showing your app accessing GBP.</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
