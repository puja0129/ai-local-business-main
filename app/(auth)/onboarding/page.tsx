"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DEMO_BUSINESS } from "@/lib/demo-data";
import {
  Building2,
  MapPin,
  Star,
  MessageSquare,
  CheckCircle2,
  ArrowRight,
  FlaskConical,
} from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();

  const handleConnect = () => {
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold">Welcome to AI Local Business</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Connect your Google Business Profile and let AI manage your local presence.
          </p>
        </div>

        {/* Dev mode notice */}
        <div className="flex items-start gap-2.5 p-3 rounded-lg bg-blue-50 border border-blue-100 mb-6">
          <FlaskConical className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium text-blue-700">Development Mode</p>
            <p className="text-xs text-blue-600 mt-0.5">
              Google Business Profile API is not configured. The demo business below has been pre-loaded with realistic sample data.
            </p>
          </div>
        </div>

        {/* Business card */}
        <Card className="border-2 border-primary/20 mb-4">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-muted-foreground uppercase tracking-wider">
                Demo Business
              </CardTitle>
              <Badge variant="demo">Demo Mode</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Building2 className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h2 className="font-bold text-lg">{DEMO_BUSINESS.name}</h2>
                <p className="text-muted-foreground text-sm">{DEMO_BUSINESS.category}</p>
                <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{DEMO_BUSINESS.location}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/50">
                <Star className="h-4 w-4 text-amber-500" />
                <div>
                  <p className="text-xs font-bold">{DEMO_BUSINESS.rating} ★</p>
                  <p className="text-[10px] text-muted-foreground">Rating</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/50">
                <MessageSquare className="h-4 w-4 text-blue-500" />
                <div>
                  <p className="text-xs font-bold">{DEMO_BUSINESS.reviewCount}</p>
                  <p className="text-[10px] text-muted-foreground">Reviews</p>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">Services</p>
              <div className="flex flex-wrap gap-1.5">
                {["Haircut", "Hair Colour", "Bridal Makeup", "Hair Spa", "Keratin Treatment"].map((s) => (
                  <span
                    key={s}
                    className="text-[11px] px-2 py-0.5 rounded-full bg-muted border border-border"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <Button className="w-full" onClick={handleConnect}>
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Connect this business
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          In production, you can connect your real Google Business Profile account here.
        </p>
      </div>
    </div>
  );
}
