"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Building2,
  CheckCircle2,
  MapPin,
  Star,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { signIn } from "next-auth/react";
import type { Business } from "@/types";

interface BusinessSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  locations: Business[];
  activeLocationId?: string;
  userEmail?: string;
  syncStatus?: string;
  syncMessage?: string;
  onSelectLocation: (locationId: string) => Promise<void>;
  onRefresh?: () => Promise<void> | void;
}

export function BusinessSwitcherModal({
  isOpen,
  onClose,
  locations,
  activeLocationId,
  userEmail,
  syncStatus,
  syncMessage,
  onSelectLocation,
  onRefresh,
}: BusinessSwitcherModalProps) {
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleSelect = async (id: string) => {
    if (id === activeLocationId) {
      onClose();
      return;
    }
    setSwitchingId(id);
    try {
      await onSelectLocation(id);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSwitchingId(null);
    }
  };

  const handleRefreshClick = async () => {
    if (!onRefresh) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-5 pb-3 border-b border-border">
          <div className="flex items-center justify-between gap-3">
            <div>
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <Building2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                Google Business Profiles
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Authorized profiles detected under <strong className="text-foreground">{userEmail || "your Google account"}</strong>
              </DialogDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshClick}
              disabled={isRefreshing}
              className="text-xs h-8 gap-1.5 flex-shrink-0"
            >
              <RefreshCw className={`h-3 w-3 ${isRefreshing ? "animate-spin" : ""}`} />
              {isRefreshing ? "Scanning..." : "Scan Google"}
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {(syncStatus === "quota_exceeded" ||
            syncStatus === "permission_denied" ||
            syncMessage?.toLowerCase().includes("quota") ||
            syncMessage?.toLowerCase().includes("403") ||
            syncMessage?.toLowerCase().includes("429")) && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                Google API quota not approved yet
              </p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Google requires verified business organization approval for the Google Business Profile management APIs.
                While your Google project quota is pending review, you can still test all local operations, places search, and Gemini AI tools.
              </p>
            </div>
          )}

          {locations.length === 0 ? (
            <div className="text-center py-10 px-4 border border-dashed border-border rounded-2xl bg-muted/5 space-y-3">
              <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                <Building2 className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">This Gmail is not owner/manager</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                We did not find any active verified Google Business Profile locations for{" "}
                <span className="font-mono text-foreground font-medium">{userEmail || "your account"}</span>.
                This Gmail is not an owner or manager of any Google Business Profile locations.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-2.5">
                <Button
                  size="sm"
                  onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
                  className="text-xs gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Switch Account
                </Button>
                <a
                  href="https://business.google.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-medium py-1.5 px-3 border border-border rounded-md hover:bg-muted"
                >
                  Go to Google Business Profile Manager
                  <ExternalLink className="h-3 w-3 ml-1" />
                </a>
              </div>
            </div>
          ) : (
            locations.map((loc) => {
              const isActive = loc.id === activeLocationId;
              const isSwitching = switchingId === loc.id;

              return (
                <div
                  key={loc.id}
                  onClick={() => handleSelect(loc.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    isActive
                      ? "border-blue-500/60 bg-blue-500/5 ring-1 ring-blue-500/30"
                      : "border-border hover:border-border/90 bg-card hover:bg-muted/30"
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0 mt-0.5 ${
                        isActive
                          ? "bg-blue-600 text-white"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      {loc.name?.[0] || "B"}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-foreground truncate">
                          {loc.name}
                        </h4>
                        {isActive && (
                          <Badge className="text-[10px] bg-blue-600 hover:bg-blue-600 text-white px-2 py-0">
                            Active Profile
                          </Badge>
                        )}
                        <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/30">
                          Google Managed
                        </span>
                      </div>

                      <p className="text-xs text-muted-foreground truncate">
                        {loc.category || "Local Business"} {loc.location ? `• ${loc.location}` : ""}
                      </p>

                      {loc.address && (
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3 flex-shrink-0" />
                          <span className="truncate">{loc.address}</span>
                        </p>
                      )}

                      <div className="flex items-center gap-3 pt-1 text-[11px] text-muted-foreground">
                        {loc.reviewCount && loc.reviewCount > 0 ? (
                          <>
                            <span className="flex items-center gap-1 text-amber-500 font-semibold">
                              <Star className="h-3 w-3 fill-amber-500" />
                              {loc.rating ? `${loc.rating} ★` : "0 ★"}
                            </span>
                            <span>•</span>
                            <span>{loc.reviewCount} reviews</span>
                          </>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-medium bg-sky-50 dark:bg-sky-950/40 px-2 py-0.5 rounded border border-sky-200 dark:border-sky-800 text-[10px]">
                            New Profile · 0 reviews
                          </span>
                        )}
                        {loc.phone && (
                          <>
                            <span>•</span>
                            <span className="truncate">{loc.phone}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0 self-center">
                    <Button
                      size="sm"
                      variant={isActive ? "secondary" : "default"}
                      disabled={isSwitching}
                      className="text-xs h-8"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelect(loc.id);
                      }}
                    >
                      {isSwitching ? (
                        <RefreshCw className="h-3 w-3 animate-spin mr-1" />
                      ) : null}
                      {isActive ? "Selected" : "Switch To This"}
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-3 bg-muted/30 border-t border-border flex items-center justify-between text-xs text-muted-foreground px-5">
          <span>
            Total: <strong>{locations.length}</strong> profile{locations.length === 1 ? "" : "s"} detected
          </span>
          <Button variant="ghost" size="sm" onClick={onClose} className="text-xs h-7">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
