"use client";

import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  Star,
  MessageSquare,
  BarChart3,
  Globe,
  ArrowRight,
  FlaskConical,
  Lock,
  Mail,
  CheckCircle2,
  KeyRound,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";

const features = [
  { icon: <Star className="h-4 w-4 text-amber-500" />, label: "AI Review Replies" },
  { icon: <MessageSquare className="h-4 w-4 text-emerald-500" />, label: "WhatsApp AI Bot" },
  { icon: <BarChart3 className="h-4 w-4 text-blue-500" />, label: "Profile Score" },
  { icon: <Globe className="h-4 w-4 text-purple-500" />, label: "Website Generator" },
];

function AuthErrorBanner() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");

  if (!error) return null;

  let message = "An error occurred during authentication. Please try again.";
  if (error === "AccessDenied") {
    message =
      "Google login access denied. If your Google Cloud app is in Testing mode, make sure your Google account email is added under 'Test users' in Google Cloud Console.";
  } else if (error === "Configuration") {
    message =
      "Google OAuth configuration error. Please verify AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET in your environment.";
  } else if (error === "OAuthCallback" || error === "OAuthCallbackError") {
    message =
      "Google OAuth callback error. Please verify the Authorized Redirect URI in Google Cloud Console matches this domain.";
  } else if (error === "OAuthSignin") {
    message = "Unable to initiate Google sign-in. Please check your network and configuration.";
  }

  return (
    <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2 animate-fade-in">
      <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
      <p className="leading-tight">{message}</p>
    </div>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState("demo@abcsalon.com");
  const [password, setPassword] = useState("demo123");
  const [isLoading, setIsLoading] = useState(false);

  const handleEmailSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Instant redirect to dashboard
    window.location.href = "/dashboard";
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    await signIn("google", { callbackUrl: "/dashboard" });
  };

  const handleDemoBypass = () => {
    window.location.href = "/dashboard";
  };

  return (
    <div className="w-full max-w-md my-8 animate-fade-in">
      {/* Logo Header */}
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary to-blue-600 shadow-md mb-3">
          <Sparkles className="h-7 w-7 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">AI Local Business</h1>
        <p className="text-muted-foreground text-xs mt-1">
          The all-in-one Google Business Profile & WhatsApp AI Growth SaaS
        </p>
      </div>

      <Card className="border border-border shadow-lg">
        <CardContent className="p-6 space-y-5">
          {/* Auth Error Banner */}
          <Suspense fallback={null}>
            <AuthErrorBanner />
          </Suspense>

          {/* Demo Credentials Box */}
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-emerald-700" />
                Demo Credentials (Pre-Configured)
              </span>
              <Badge variant="success" className="text-[10px] py-0">Ready</Badge>
            </div>
            <div className="text-[11px] text-emerald-800 space-y-0.5 font-mono">
              <p>Email: <strong className="font-semibold">demo@abcsalon.com</strong></p>
              <p>Password: <strong className="font-semibold">demo123</strong></p>
            </div>
          </div>

          {/* Email / Password Form */}
          <form onSubmit={handleEmailSignIn} className="space-y-3.5">
            <div className="space-y-1">
              <Label className="text-xs">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 text-xs h-9"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 text-xs h-9"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs h-9 shadow-sm"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing In...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-1.5">
                  Sign In to Dashboard (ABC Salon)
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              )}
            </Button>
          </form>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-border w-full" />
            <span className="bg-card px-2 text-[10px] uppercase text-muted-foreground tracking-wider font-semibold">Or</span>
          </div>

          {/* 1-Click Fast Demo Pass */}
          <Button
            type="button"
            variant="outline"
            className="w-full border-emerald-300 bg-emerald-50/30 hover:bg-emerald-50 text-emerald-800 text-xs h-9 font-medium"
            onClick={handleDemoBypass}
          >
            <FlaskConical className="h-3.5 w-3.5 mr-1.5 text-emerald-600" />
            1-Click Quick Demo Login (No Password Needed)
          </Button>

          {/* Google OAuth Option */}
          <Button
            type="button"
            variant="outline"
            className="w-full text-xs h-9 text-muted-foreground hover:text-foreground"
            onClick={handleGoogleSignIn}
          >
            <svg className="h-3.5 w-3.5 mr-2" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Sign in with Google Account
          </Button>

          {/* Feature Highlights mini grid */}
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {features.map((f) => (
              <div key={f.label} className="flex items-center gap-1.5 p-1.5 rounded-lg bg-muted/40 text-[10px] text-muted-foreground">
                {f.icon}
                <span>{f.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
