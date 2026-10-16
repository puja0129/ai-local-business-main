"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  ShieldCheck,
  LogOut,
  Unlink,
  MessageSquare,
  KeyRound,
  ExternalLink,
  RefreshCw,
  Plus,
  SlidersHorizontal,
  Lock,
  Database,
  Sparkles,
  Building2,
  MapPin,
  Phone,
  Globe,
  Star,
  Edit3,
  Search,
  Copy,
  Tag,
  X,
  Check,
} from "lucide-react";
import { OAuthErrorHelper } from "@/components/oauth-error-helper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { signOut, signIn } from "next-auth/react";


interface HealthInfo {
  status: "CONNECTED" | "NEEDS_CONFIGURATION" | "PERMISSION_REQUIRED" | "ERROR";
  message: string;
  phoneNumberId?: string;
  displayPhoneNumber?: string;
  verifiedName?: string;
}

interface SettingsClientProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  } | null;
  isGoogleConfigured: boolean;
  initialWhatsAppHealth?: HealthInfo;
  initialGeminiHealth?: HealthInfo;
  initialOpenAIHealth?: HealthInfo;
  initialSupabaseHealth?: HealthInfo;
  initialPlacesHealth?: HealthInfo;
  initialCloudinaryHealth?: HealthInfo;
  initialDatabaseHealth?: HealthInfo;
  initialGoogleHealth?: HealthInfo;
}

export function SettingsClient({
  user,
  isGoogleConfigured,
  initialWhatsAppHealth = {
    status: "NEEDS_CONFIGURATION",
    message: "Missing WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID.",
  },
  initialGeminiHealth,
  initialOpenAIHealth = {
    status: "NEEDS_CONFIGURATION",
    message: "Missing GEMINI_API_KEY.",
  },
  initialSupabaseHealth = {
    status: "NEEDS_CONFIGURATION",
    message: "Missing NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
  },
  initialPlacesHealth = {
    status: "NEEDS_CONFIGURATION",
    message: "Missing GOOGLE_PLACES_API_KEY in environment.",
  },
  initialCloudinaryHealth = {
    status: "NEEDS_CONFIGURATION",
    message: "Missing CLOUDINARY credentials in environment.",
  },
  initialDatabaseHealth = {
    status: "NEEDS_CONFIGURATION",
    message: "Missing DATABASE_URL in environment.",
  },
  initialGoogleHealth = {
    status: "NEEDS_CONFIGURATION",
    message: "Missing Google OAuth credentials.",
  },
}: SettingsClientProps) {
  const isConnected = !!user?.email;
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [isSubmittingWhatsApp, setIsSubmittingWhatsApp] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [connectSuccess, setConnectSuccess] = useState<string | null>(null);

  const [biz, setBiz] = useState<any>({
    name: user?.name || "Business Profile",
    category: "Local Business",
    location: "",
    address: "",
    phone: "",
    website: "",
    email: user?.email || "",
    rating: 0,
    reviewCount: 0,
  });
  const [isEditBizModalOpen, setIsEditBizModalOpen] = useState(false);
  const [isSavingBiz, setIsSavingBiz] = useState(false);
  const [isSyncingGBP, setIsSyncingGBP] = useState(false);
  const [bizNotice, setBizNotice] = useState<string | null>(null);
  const [locations, setLocations] = useState<any[]>([]);

  const [bizForm, setBizForm] = useState({
    name: "",
    category: "",
    location: "",
    address: "",
    phone: "",
    website: "",
    email: user?.email || "",
  });

  // Google Review Funnel & Place ID states
  const [placeId, setPlaceId] = useState("ChIJ7894981048102948");
  const [reviewLink, setReviewLink] = useState("https://search.google.com/local/writereview?placeid=ChIJ7894981048102948");
  const [quickTags, setQuickTags] = useState<string[]>(["Friendly staff", "Fast service", "Clean", "Good price"]);
  const [newTagInput, setNewTagInput] = useState("");
  const [autoReplyMode, setAutoReplyMode] = useState<"manual" | "approve" | "auto">("approve");

  const [isFindPlaceModalOpen, setIsFindPlaceModalOpen] = useState(false);
  const [placeSearchQuery, setPlaceSearchQuery] = useState("");
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [placeSearchResults, setPlaceSearchResults] = useState<any[]>([]);
  const [searchPlaceError, setSearchPlaceError] = useState<string | null>(null);
  const [funnelSaveNotice, setFunnelSaveNotice] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadBizData = () => {
    fetch("/api/business")
      .then((r) => r.json())
      .then((d) => {
        if (d.business) {
          setBiz(d.business);
          const pId = d.business.googlePlaceId || d.business.placeId || "ChIJ7894981048102948";
          setPlaceId(pId);
          setReviewLink(d.business.reviewLink || `https://search.google.com/local/writereview?placeid=${pId}`);
          if (d.business.quickTags && Array.isArray(d.business.quickTags) && d.business.quickTags.length > 0) {
            setQuickTags(d.business.quickTags);
          }
          if (d.business.autoReplyMode) {
            setAutoReplyMode(d.business.autoReplyMode);
          }
          setBizForm({
            name: d.business.name || "",
            category: d.business.category || "",
            location: d.business.location || "",
            address: d.business.address || "",
            phone: d.business.phone || "",
            website: d.business.website || "",
            email: d.business.email || user?.email || "",
          });
        }
        if (d.locations) {
          setLocations(d.locations);
        }
      })
      .catch(() => {});
  };

  const handleSearchPlaces = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placeSearchQuery.trim()) return;
    setIsSearchingPlaces(true);
    setSearchPlaceError(null);
    try {
      const res = await fetch("/api/settings/place-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "search", query: placeSearchQuery.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.results) {
        setPlaceSearchResults(data.results);
        if (data.results.length === 0) {
          setSearchPlaceError("No matching places found. Try a broader search query.");
        }
      } else {
        setSearchPlaceError(data.error || "Failed to search places.");
      }
    } catch (err: any) {
      setSearchPlaceError(err.message || "Network error");
    } finally {
      setIsSearchingPlaces(false);
    }
  };

  const handleSelectPlace = async (selected: any) => {
    const selectedPlaceId = selected.id;
    setPlaceId(selectedPlaceId);
    const generated = `https://search.google.com/local/writereview?placeid=${selectedPlaceId}`;
    setReviewLink(generated);
    try {
      await fetch("/api/settings/place-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_place_id", placeId: selectedPlaceId }),
      });
      setFunnelSaveNotice(`Saved Google Place ID: ${selectedPlaceId}`);
      setTimeout(() => setFunnelSaveNotice(null), 4000);
      setIsFindPlaceModalOpen(false);
      loadBizData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddQuickTag = () => {
    if (!newTagInput.trim()) return;
    if (quickTags.includes(newTagInput.trim())) {
      setNewTagInput("");
      return;
    }
    const updated = [...quickTags, newTagInput.trim()];
    setQuickTags(updated);
    setNewTagInput("");
  };

  const handleRemoveQuickTag = (tagToRemove: string) => {
    setQuickTags(quickTags.filter((t) => t !== tagToRemove));
  };

  const handleSaveFunnelSettings = async () => {
    try {
      const res = await fetch("/api/settings/place-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_funnel_settings",
          placeId,
          quickTags,
          autoReplyMode,
        }),
      });
      if (res.ok) {
        setFunnelSaveNotice("Review Funnel settings saved successfully!");
        setTimeout(() => setFunnelSaveNotice(null), 3500);
        loadBizData();
      }
    } catch (e) {
      console.error(e);
    }
  };


  useEffect(() => {
    loadBizData();
  }, [user]);

  const handleSwitchLocation = async (locId: string) => {
    setIsSyncingGBP(true);
    try {
      const res = await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "select_location", locationId: locId }),
      });
      const data = await res.json();
      if (data.business) {
        setBiz(data.business);
        loadBizData();
        setBizNotice(`Switched to "${data.business.name}".`);
        setTimeout(() => setBizNotice(null), 4000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSyncingGBP(false);
    }
  };

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingBiz(true);
    setBizNotice(null);
    try {
      const res = await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bizForm),
      });
      const data = await res.json();
      if (res.ok && data.business) {
        setBiz(data.business);
        setBizNotice("Business Profile updated successfully!");
        setTimeout(() => {
          setIsEditBizModalOpen(false);
          setBizNotice(null);
        }, 1200);
      } else {
        throw new Error(data.error || "Failed to update profile");
      }
    } catch (err: any) {
      setBizNotice(err.message || "Failed to save");
    } finally {
      setIsSavingBiz(false);
    }
  };

  const handleSyncGBP = async () => {
    setIsSyncingGBP(true);
    try {
      const res = await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_gbp" }),
      });
      const data = await res.json();
      if (data.business) {
        setBiz(data.business);
        alert(data.message || "Google Business Profile synchronized successfully.");
      }
    } catch (err) {
      alert("Failed to sync from Google Business Profile.");
    } finally {
      setIsSyncingGBP(false);
    }
  };

  const [waForm, setWaForm] = useState({
    accessToken: "",
    phoneNumberId: "",
    wabaId: "",
    verifyToken: "ai_local_business_verify_token_2026",
  });

  const handleConnectWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingWhatsApp(true);
    setConnectError(null);
    setConnectSuccess(null);

    try {
      const res = await fetch("/api/whatsapp/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(waForm),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to verify Meta WhatsApp credentials.");
      }

      setConnectSuccess(data.message || "Connected successfully!");
      setWhatsappHealth({
        status: "CONNECTED",
        message: `Connected & Active: ${data.details?.displayPhoneNumber || waForm.phoneNumberId} (${data.details?.verifiedName || "Verified"})`,
        phoneNumberId: data.details?.id || waForm.phoneNumberId,
        displayPhoneNumber: data.details?.displayPhoneNumber,
        verifiedName: data.details?.verifiedName,
      });

      setTimeout(() => {
        setIsConnectModalOpen(false);
        setConnectSuccess(null);
      }, 1500);
    } catch (err: any) {
      setConnectError(err.message || "Connection failed.");
    } finally {
      setIsSubmittingWhatsApp(false);
    }
  };

  // Google Gemini AI State & Handlers
  const [geminiHealth, setGeminiHealth] = useState<HealthInfo>(
    initialGeminiHealth || initialOpenAIHealth || {
      status: "NEEDS_CONFIGURATION",
      message: "Missing GEMINI_API_KEY in environment.",
    }
  );
  const [isTestingGemini, setIsTestingGemini] = useState(false);
  const [geminiTestResult, setGeminiTestResult] = useState<{
    status: "idle" | "testing" | "success" | "error";
    message: string;
  }>({ status: "idle", message: "" });
  const [isGeminiModalOpen, setIsGeminiModalOpen] = useState(false);
  const [geminiKeyInput, setGeminiKeyInput] = useState("");
  const [isSubmittingGemini, setIsSubmittingGemini] = useState(false);
  const [geminiModalError, setGeminiModalError] = useState<string | null>(null);
  const [geminiModalSuccess, setGeminiModalSuccess] = useState<string | null>(null);

  const handleTestGemini = async () => {
    setIsTestingGemini(true);
    setGeminiTestResult({ status: "testing", message: "Connecting to Google Gemini API (gemini-2.5-flash)..." });
    try {
      const res = await fetch("/api/gemini/test", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) {
        setGeminiTestResult({
          status: "success",
          message: "Connected",
        });
        setGeminiHealth({
          status: "CONNECTED",
          message: data.message || "Connected & Active: Google Gemini API authenticated successfully (gemini-2.5-flash).",
        });
      } else {
        const errMsg = data.message || data.error || "Failed to connect to Google Gemini API.";
        setGeminiTestResult({
          status: "error",
          message: errMsg,
        });
        setGeminiHealth({
          status: "ERROR",
          message: errMsg,
        });
      }
    } catch (err: any) {
      const errMsg = err?.message || "Failed to reach Gemini API endpoint.";
      setGeminiTestResult({
        status: "error",
        message: errMsg,
      });
      setGeminiHealth({
        status: "ERROR",
        message: errMsg,
      });
    } finally {
      setIsTestingGemini(false);
    }
  };

  const handleConnectGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingGemini(true);
    setGeminiModalError(null);
    setGeminiModalSuccess(null);

    try {
      const res = await fetch("/api/gemini/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: geminiKeyInput }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || "Failed to verify Google Gemini API Key.");
      }

      setGeminiModalSuccess("Connected to Google Gemini successfully!");
      setGeminiHealth({
        status: "CONNECTED",
        message: data.message || "Connected & Active: Google Gemini API authenticated successfully (gemini-2.5-flash).",
      });
      setGeminiTestResult({
        status: "success",
        message: "Connected",
      });

      setTimeout(() => {
        setIsGeminiModalOpen(false);
        setGeminiModalSuccess(null);
      }, 1500);
    } catch (err: any) {
      setGeminiModalError(err.message || "Connection failed.");
    } finally {
      setIsSubmittingGemini(false);
    }
  };

  // OpenAI Modal State & Handler
  const [isOpenAIModalOpen, setIsOpenAIModalOpen] = useState(false);
  const [isSubmittingOpenAI, setIsSubmittingOpenAI] = useState(false);
  const [openaiKey, setOpenaiKey] = useState("");
  const [openaiError, setOpenaiError] = useState<string | null>(null);
  const [openaiSuccess, setOpenaiSuccess] = useState<string | null>(null);

  const handleConnectOpenAI = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingOpenAI(true);
    setOpenaiError(null);
    setOpenaiSuccess(null);

    try {
      const res = await fetch("/api/openai/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: openaiKey }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to verify OpenAI API Key.");
      }

      setOpenaiSuccess(data.message || "Connected to OpenAI successfully!");
      setOpenaiHealth({
        status: "CONNECTED",
        message: "Connected & Active: OpenAI API authenticated successfully (GPT-4o & DALL-E ready).",
      });

      setTimeout(() => {
        setIsOpenAIModalOpen(false);
        setOpenaiSuccess(null);
      }, 1500);
    } catch (err: any) {
      setOpenaiError(err.message || "Connection failed.");
    } finally {
      setIsSubmittingOpenAI(false);
    }
  };

  // Supabase Modal State & Handler
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);
  const [isSubmittingSupabase, setIsSubmittingSupabase] = useState(false);
  const [supabaseForm, setSupabaseForm] = useState({
    url: "",
    anonKey: "",
    serviceRoleKey: "",
  });
  const [supabaseError, setSupabaseError] = useState<string | null>(null);
  const [supabaseSuccess, setSupabaseSuccess] = useState<string | null>(null);

  const handleConnectSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingSupabase(true);
    setSupabaseError(null);
    setSupabaseSuccess(null);

    try {
      const res = await fetch("/api/supabase/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(supabaseForm),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to verify Supabase configuration.");
      }

      setSupabaseSuccess(data.message || "Connected to Supabase successfully!");
      setSupabaseHealth({
        status: "CONNECTED",
        message: "Connected & Active: Supabase PostgreSQL database reachable and responsive.",
      });

      setTimeout(() => {
        setIsSupabaseModalOpen(false);
        setSupabaseSuccess(null);
      }, 1500);
    } catch (err: any) {
      setSupabaseError(err.message || "Connection failed.");
    } finally {
      setIsSubmittingSupabase(false);
    }
  };


  // Cloudinary Modal State & Handler
  const [isCloudinaryModalOpen, setIsCloudinaryModalOpen] = useState(false);
  const [isSubmittingCloudinary, setIsSubmittingCloudinary] = useState(false);
  const [cloudinaryForm, setCloudinaryForm] = useState({
    cloudName: "",
    apiKey: "",
    apiSecret: "",
  });
  const [cloudinaryError, setCloudinaryError] = useState<string | null>(null);
  const [cloudinarySuccess, setCloudinarySuccess] = useState<string | null>(null);

  const handleConnectCloudinary = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingCloudinary(true);
    setCloudinaryError(null);
    setCloudinarySuccess(null);
    try {
      const res = await fetch("/api/cloudinary/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cloudinaryForm),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to verify Cloudinary credentials.");
      }
      setCloudinarySuccess(data.message || "Connected to Cloudinary successfully!");
      setCloudinaryHealth({
        status: "CONNECTED",
        message: "Connected & Active: Cloudinary Media Storage configured.",
      });
      setTimeout(() => {
        setIsCloudinaryModalOpen(false);
        setCloudinarySuccess(null);
      }, 1500);
    } catch (err: any) {
      setCloudinaryError(err.message || "Connection failed.");
    } finally {
      setIsSubmittingCloudinary(false);
    }
  };

  const [whatsappHealth, setWhatsappHealth] = useState<HealthInfo>(initialWhatsAppHealth);
  const [openaiHealth, setOpenaiHealth] = useState<HealthInfo>(initialOpenAIHealth);
  const [supabaseHealth, setSupabaseHealth] = useState<HealthInfo>(initialSupabaseHealth);
  const [placesHealth, setPlacesHealth] = useState<HealthInfo>(initialPlacesHealth);
  const [cloudinaryHealth, setCloudinaryHealth] = useState<HealthInfo>(initialCloudinaryHealth);
  const [databaseHealth, setDatabaseHealth] = useState<HealthInfo>(initialDatabaseHealth);
  const [googleHealth, setGoogleHealth] = useState<HealthInfo>(initialGoogleHealth);

  const [testingServices, setTestingServices] = useState<Record<string, boolean>>({});
  const [serviceTestResults, setServiceTestResults] = useState<Record<string, { status: "success" | "error"; message: string }>>({});

  const handleTestService = async (service: string) => {
    setTestingServices((prev) => ({ ...prev, [service]: true }));
    try {
      const res = await fetch(`/api/integrations/test?service=${service}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) {
        setServiceTestResults((prev) => ({
          ...prev,
          [service]: { status: "success", message: data.message || "Connected successfully." },
        }));
        const updated: HealthInfo = {
          status: "CONNECTED",
          message: data.message || "Connected & Active.",
        };
        if (service === "gemini") setGeminiHealth(updated);
        if (service === "database") setDatabaseHealth(updated);
        if (service === "google" || service === "gbp") setGoogleHealth(updated);
        if (service === "places") setPlacesHealth(updated);
        if (service === "cloudinary") setCloudinaryHealth(updated);
        if (service === "whatsapp") setWhatsappHealth(updated);
      } else {
        const errMsg = data.message || data.error || `Connection test failed for ${service}.`;
        setServiceTestResults((prev) => ({
          ...prev,
          [service]: { status: "error", message: errMsg },
        }));
        const updated: HealthInfo = {
          status: data.status === "PERMISSION_REQUIRED" ? "PERMISSION_REQUIRED" : "ERROR",
          message: errMsg,
        };
        if (service === "gemini") setGeminiHealth(updated);
        if (service === "database") setDatabaseHealth(updated);
        if (service === "google" || service === "gbp") setGoogleHealth(updated);
        if (service === "places") setPlacesHealth(updated);
        if (service === "cloudinary") setCloudinaryHealth(updated);
        if (service === "whatsapp") setWhatsappHealth(updated);
      }
    } catch (err: any) {
      const errMsg = err?.message || "Failed to reach test endpoint.";
      setServiceTestResults((prev) => ({
        ...prev,
        [service]: { status: "error", message: errMsg },
      }));
    } finally {
      setTestingServices((prev) => ({ ...prev, [service]: false }));
    }
  };

  const handleRefreshStatuses = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/integrations/status");
      if (res.ok) {
        const data = await res.json();
        if (data.whatsapp) setWhatsappHealth(data.whatsapp);
        if (data.gemini) setGeminiHealth(data.gemini);
        if (data.openai) setOpenaiHealth(data.openai);
        if (data.supabase) setSupabaseHealth(data.supabase);
        if (data.places) setPlacesHealth(data.places);
        if (data.cloudinary) setCloudinaryHealth(data.cloudinary);
        if (data.database) setDatabaseHealth(data.database);
        if (data.googleOAuth) {
          setGoogleHealth({
            status: data.googleOAuth.status,
            message: data.userSession?.message || data.googleOAuth.message,
          });
        }
      }
    } catch (err) {
      console.error("[Settings] Error refreshing integration status:", err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleDisconnect = async () => {
    if (confirm("Are you sure you want to disconnect your Google Account? You will be signed out and previous account data will be isolated.")) {
      setIsDisconnecting(true);
      try {
        await fetch("/api/business", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "disconnect" }),
        });
      } catch {}
      await signOut({ callbackUrl: "/login" });
    }
  };

  const handleSwitchAccount = async () => {
    await signIn("google", { callbackUrl: "/settings" });
  };

  const handleConnectGoogle = async () => {
    await signIn("google", { callbackUrl: "/settings" });
  };

  const getStatusBadge = (status: HealthInfo["status"]) => {
    switch (status) {
      case "CONNECTED":
        return {
          label: "Connected & Active",
          variant: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
        };
      case "PERMISSION_REQUIRED":
        return {
          label: "Permission Required",
          variant: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
        };
      case "ERROR":
        return {
          label: "Connection Error",
          variant: "bg-destructive/15 text-destructive border-destructive/30",
        };
      case "NEEDS_CONFIGURATION":
      default:
        return {
          label: "Needs Configuration",
          variant: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
        };
    }
  };

  const isWhatsAppActive = whatsappHealth.status === "CONNECTED";

  return (
    <div className="p-6 max-w-3xl mx-auto animate-fade-in text-foreground">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight mb-1">Settings & Integrations</h1>
          <p className="text-sm text-muted-foreground">
            Manage your connected Google Account, WhatsApp Cloud API, and business settings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefreshStatuses}
            disabled={isRefreshing}
            className="text-xs h-8 gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            {isRefreshing ? "Checking..." : "Re-check APIs"}
          </Button>
          {isConnected && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDisconnect}
              disabled={isDisconnecting}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30 text-xs h-8 gap-1.5"
            >
              <Unlink className="h-3.5 w-3.5" />
              {isDisconnecting ? "Disconnecting..." : "Disconnect Google"}
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-6">
        {/* Google Connection Section */}
        <div className="border border-border bg-card rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              <h2 className="font-semibold text-sm">Google OAuth & Account Connection</h2>
            </div>
            {isConnected ? (
              <Badge variant="success" className="gap-1 text-xs py-0.5">
                <CheckCircle2 className="h-3 w-3" /> Connected & Active
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-xs">
                Not Connected
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            Connected Google account allows managing Google Business Profile reviews, posts, and real rankings.
          </p>

          {isConnected ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
              <div className="flex items-center gap-3.5">
                {user.image ? (
                  <Image
                    src={user.image}
                    alt={user.name || "Google User"}
                    width={48}
                    height={48}
                    className="rounded-full border-2 border-emerald-500/30 flex-shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-emerald-600/20 text-emerald-700 flex items-center justify-center font-bold text-lg flex-shrink-0">
                    {user.name?.[0] || user.email?.[0] || "G"}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-foreground">
                      {user.name || "Google Account"}
                    </p>
                    <span className="text-[10px] font-semibold bg-emerald-600/15 text-emerald-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3" /> Linked
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground font-mono flex items-center gap-1.5 mt-0.5">
                    <Mail className="h-3 w-3 text-muted-foreground/70" />
                    {user.email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSwitchAccount}
                  className="text-xs h-8 text-blue-600 dark:text-blue-400 border-blue-500/30 hover:bg-blue-500/10"
                >
                  <RefreshCw className="h-3.5 w-3.5 mr-1" />
                  Switch Google Account
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDisconnect}
                  disabled={isDisconnecting}
                  className="text-xs h-8 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                >
                  <Unlink className="h-3.5 w-3.5 mr-1" />
                  Disconnect
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 p-4 rounded-lg bg-muted/40 border border-border/60">
              <div>
                <p className="text-xs font-semibold text-foreground">No Google Account Connected</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Sign in with your Google account to sync reviews and business data.
                </p>
              </div>
              <Button
                size="sm"
                onClick={handleConnectGoogle}
                className="text-xs h-8 bg-primary hover:bg-primary/90"
              >
                Connect Google Account
              </Button>
            </div>
          )}

          {!isConnected && (
            <div className="mt-4">
              <OAuthErrorHelper emailAttempted={user?.email || "darshikpatel10@gmail.com"} />
            </div>
          )}
        </div>

        {/* WhatsApp Business API Connection Section */}
        <div className="border border-border bg-card rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-emerald-600" />
              <h2 className="font-semibold text-sm">WhatsApp Business Cloud API</h2>
            </div>
            {isWhatsAppActive ? (
              <Badge variant="success" className="gap-1 text-xs py-0.5">
                <CheckCircle2 className="h-3 w-3" /> API Connected & Verified
              </Badge>
            ) : (
              <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium border ${getStatusBadge(whatsappHealth.status).variant}`}>
                {getStatusBadge(whatsappHealth.status).label}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            Connect Meta WhatsApp Cloud API credentials to send automated review requests and run AI Chatbot live.
          </p>

          <div className="p-3.5 rounded-lg bg-muted/40 border border-border/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-foreground">
                {whatsappHealth.message}
              </p>
              <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                Variables: WHATSAPP_ACCESS_TOKEN & WHATSAPP_PHONE_NUMBER_ID
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Button
                size="sm"
                variant={isWhatsAppActive ? "outline" : "default"}
                onClick={() => setIsConnectModalOpen(true)}
                className={`text-xs h-8 gap-1.5 ${
                  !isWhatsAppActive ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {isWhatsAppActive ? "Update Meta Keys" : "Connect WhatsApp API"}
              </Button>
              <Link
                href="/whatsapp"
                className="text-xs font-semibold text-emerald-600 hover:underline flex items-center gap-1"
              >
                Open Suite
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>

        {/* Google Gemini AI Engine Section */}
        <div className="border border-border bg-card rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-blue-500" />
              <h2 className="font-semibold text-sm">Google Gemini AI Engine</h2>
              <Badge variant="outline" className="text-[10px] py-0 px-1.5 font-mono text-blue-600 dark:text-blue-400 border-blue-500/30">
                gemini-2.5-flash
              </Badge>
            </div>
            {geminiHealth.status === "CONNECTED" ? (
              <Badge variant="success" className="gap-1 text-xs py-0.5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30">
                <CheckCircle2 className="h-3 w-3" /> Connected
              </Badge>
            ) : (
              <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium border ${getStatusBadge(geminiHealth.status).variant}`}>
                {getStatusBadge(geminiHealth.status).label}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            Powers AI review writing on /review/[slug], 1-click Google review replies, marketing post captions, competitor intelligence, and automated website generation.
          </p>

          <div className="p-3.5 rounded-lg bg-muted/40 border border-border/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-foreground">
                {geminiTestResult.status === "success"
                  ? geminiTestResult.message
                  : geminiTestResult.status === "error"
                  ? geminiTestResult.message
                  : geminiHealth.message}
              </p>
              <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                Model: gemini-2.5-flash &nbsp;|&nbsp; Variable: GEMINI_API_KEY (Server-side)
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Button
                id="test-gemini-btn"
                size="sm"
                variant="outline"
                onClick={handleTestGemini}
                disabled={isTestingGemini}
                className="text-xs h-8 gap-1.5 border-blue-500/40 hover:bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isTestingGemini ? "animate-spin" : ""}`} />
                {isTestingGemini ? "Testing..." : "Test Gemini"}
              </Button>
              <Button
                size="sm"
                variant="default"
                onClick={() => setIsGeminiModalOpen(true)}
                className="text-xs h-8 gap-1.5 bg-blue-600 hover:bg-blue-700 text-white"
              >
                <KeyRound className="h-3.5 w-3.5" />
                {geminiHealth.status === "CONNECTED" ? "Update Key" : "Configure Key"}
              </Button>
            </div>
          </div>

          {/* Test feedback banner */}
          {geminiTestResult.status === "success" && (
            <div className="mt-3 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span><strong>Connected:</strong> Google Gemini API authenticated successfully and active with model gemini-2.5-flash.</span>
            </div>
          )}
          {geminiTestResult.status === "error" && (
            <div className="mt-3 p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
              <X className="h-4 w-4 shrink-0" />
              <span><strong>Error:</strong> {geminiTestResult.message}</span>
            </div>
          )}
        </div>

        {/* WhatsApp Connection Modal */}
        <Dialog open={isConnectModalOpen} onOpenChange={setIsConnectModalOpen}>
          <DialogContent className="sm:max-w-[480px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-emerald-600" />
                Connect Meta WhatsApp Cloud API
              </DialogTitle>
              <DialogDescription>
                Enter your Meta Developer credentials to enable automated messaging, AI chatbot replies, and live booking confirmations.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleConnectWhatsApp} className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="wa-token" className="text-xs font-semibold">
                  Meta Access Token <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="wa-token"
                  placeholder="EAA..."
                  value={waForm.accessToken}
                  onChange={(e) => setWaForm({ ...waForm, accessToken: e.target.value })}
                  required
                  type="password"
                  className="text-xs font-mono"
                />
                <p className="text-[10px] text-muted-foreground">
                  Temporary Access Token or System User Token from Meta Developer Portal.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="wa-phone-id" className="text-xs font-semibold">
                  Phone Number ID <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="wa-phone-id"
                  placeholder="e.g. 104829104859201"
                  value={waForm.phoneNumberId}
                  onChange={(e) => setWaForm({ ...waForm, phoneNumberId: e.target.value })}
                  required
                  className="text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="wa-waba-id" className="text-xs font-semibold">
                  WhatsApp Business Account ID <span className="text-muted-foreground font-normal">(Optional)</span>
                </Label>
                <Input
                  id="wa-waba-id"
                  placeholder="e.g. 103928174620194"
                  value={waForm.wabaId}
                  onChange={(e) => setWaForm({ ...waForm, wabaId: e.target.value })}
                  className="text-xs font-mono"
                />
              </div>

              <div className="p-3 rounded-lg bg-muted/60 border border-border/60 space-y-1.5 text-[11px]">
                <p className="font-semibold text-foreground flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-emerald-600" />
                  Webhook Setup for Meta Developers:
                </p>
                <p className="text-muted-foreground">
                  <strong>Callback URL:</strong>{" "}
                  <code className="text-foreground bg-background px-1 py-0.5 rounded border border-border/40 select-all">
                    https://ai-local-business-main-dusky.vercel.app/api/whatsapp/webhook
                  </code>
                </p>
                <p className="text-muted-foreground">
                  <strong>Verify Token:</strong>{" "}
                  <code className="text-foreground bg-background px-1 py-0.5 rounded border border-border/40 select-all">
                    ai_local_business_verify_token_2026
                  </code>
                </p>
              </div>

              {connectError && (
                <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                  {connectError}
                </div>
              )}

              {connectSuccess && (
                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  {connectSuccess}
                </div>
              )}

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsConnectModalOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmittingWhatsApp}
                  className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {isSubmittingWhatsApp ? "Verifying with Meta..." : "Verify & Connect Live"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* API Configuration Status Overview */}
        <div className="border border-border bg-card rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-semibold text-sm">API Configuration Status</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefreshStatuses}
              disabled={isRefreshing}
              className="h-7 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
            >
              <RefreshCw className={`h-3 w-3 ${isRefreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            Status of all backend API keys verified via server-side health checks.
          </p>
          <div className="space-y-2.5">
          <div className="space-y-3">
            {[
              {
                id: "gemini",
                name: "Google Gemini AI (gemini-2.5-flash)",
                key: "GEMINI_API_KEY",
                status: geminiHealth.status === "CONNECTED" ? "Connected & Active" : getStatusBadge(geminiHealth.status).label,
                badgeVariant: getStatusBadge(geminiHealth.status).variant,
                details: geminiHealth.message || "Missing GEMINI_API_KEY in environment.",
                onAction: () => setIsGeminiModalOpen(true),
                actionLabel: "Configure Key",
              },
              {
                id: "database",
                name: "PostgreSQL Database (Prisma ORM)",
                key: "DATABASE_URL",
                status: databaseHealth.status === "CONNECTED" ? "Connected & Active" : getStatusBadge(databaseHealth.status).label,
                badgeVariant: getStatusBadge(databaseHealth.status).variant,
                details: databaseHealth.message || "Database connection status pending verification.",
                onAction: () => setIsSupabaseModalOpen(true),
                actionLabel: "Configure DB",
              },
              {
                id: "google",
                name: "Google OAuth & Google Business Profile (GBP)",
                key: "AUTH_GOOGLE_ID & AUTH_GOOGLE_SECRET (business.manage scope)",
                status: googleHealth.status === "CONNECTED" ? "Connected & Active" : getStatusBadge(googleHealth.status).label,
                badgeVariant: getStatusBadge(googleHealth.status).variant,
                details: googleHealth.message || (isConnected ? `Authenticated as ${user?.email}` : "Sign in required to grant Google Business Profile permissions."),
                onAction: isConnected ? handleSwitchAccount : handleConnectGoogle,
                actionLabel: isConnected ? "Switch Account" : "Sign In",
              },
              {
                id: "places",
                name: "Google Places API (New)",
                key: "GOOGLE_PLACES_API_KEY / GOOGLE_API_KEY",
                status: placesHealth.status === "CONNECTED" ? "Connected & Active" : getStatusBadge(placesHealth.status).label,
                badgeVariant: getStatusBadge(placesHealth.status).variant,
                details: placesHealth.message || "Missing GOOGLE_PLACES_API_KEY in environment.",
                onAction: () => setIsFindPlaceModalOpen(true),
                actionLabel: "Find Place ID",
              },
              {
                id: "cloudinary",
                name: "Cloudinary Media Studio",
                key: "CLOUDINARY_CLOUD_NAME, API_KEY & API_SECRET",
                status: cloudinaryHealth.status === "CONNECTED" ? "Connected & Active" : getStatusBadge(cloudinaryHealth.status).label,
                badgeVariant: getStatusBadge(cloudinaryHealth.status).variant,
                details: cloudinaryHealth.message || "Missing Cloudinary credentials for media upload.",
                onAction: () => setIsCloudinaryModalOpen(true),
                actionLabel: "Configure Cloudinary",
              },
              {
                id: "whatsapp",
                name: "Meta WhatsApp Cloud API (Graph API v21.0)",
                key: "WHATSAPP_ACCESS_TOKEN & PHONE_NUMBER_ID",
                status: whatsappHealth.status === "CONNECTED" ? "Connected & Active" : getStatusBadge(whatsappHealth.status).label,
                badgeVariant: getStatusBadge(whatsappHealth.status).variant,
                details: whatsappHealth.message || "Connect Meta WhatsApp Cloud API credentials.",
                onAction: () => setIsConnectModalOpen(true),
                actionLabel: whatsappHealth.status === "CONNECTED" ? "Update Keys" : "Connect",
              },
            ].map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-lg bg-muted/40 border border-border/60 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">{item.name}</p>
                    <p className="text-[10px] text-muted-foreground font-mono truncate">{item.key}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-medium border ${item.badgeVariant}`}
                    >
                      {item.status}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleTestService(item.id)}
                      disabled={testingServices[item.id]}
                      className="text-[11px] h-6 px-2.5 font-medium border-border/80 hover:bg-muted"
                    >
                      {testingServices[item.id] ? (
                        <>
                          <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                          Testing...
                        </>
                      ) : (
                        "Test connection"
                      )}
                    </Button>
                    {item.onAction && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={item.onAction}
                        className="text-[11px] h-6 px-2.5 font-medium"
                      >
                        {item.actionLabel}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Response details / exact error */}
                <div className="text-[11px] text-muted-foreground pt-1.5 border-t border-border/40 flex items-start gap-1.5">
                  <span className="font-semibold text-foreground shrink-0">Status Details:</span>
                  <span className={item.status.includes("Error") || item.status.includes("Needs") ? "text-amber-600 dark:text-amber-400 font-mono text-[10px] break-all" : "text-muted-foreground text-[11px]"}>
                    {item.details}
                  </span>
                </div>
              </div>
            ))}
          </div>
          </div>
        </div>

        {/* Google Gemini Connection Modal */}
        <Dialog open={isGeminiModalOpen} onOpenChange={setIsGeminiModalOpen}>
          <DialogContent className="sm:max-w-[460px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-600" />
                Connect Google Gemini API
              </DialogTitle>
              <DialogDescription>
                Provide your Google Gemini API key to enable AI review generation, 1-click review replies, post captions, and website generator using model <code>gemini-2.5-flash</code>.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleConnectGemini} className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="gemini-modal-key" className="text-xs font-semibold">
                  Google Gemini API Key <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="gemini-modal-key"
                  placeholder="AIzaSy... or AQ.Ab8..."
                  value={geminiKeyInput}
                  onChange={(e) => setGeminiKeyInput(e.target.value)}
                  required
                  type="password"
                  className="text-xs font-mono"
                />
                <p className="text-[11px] text-muted-foreground">
                  Get your free API key from{" "}
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline font-medium"
                  >
                    aistudio.google.com/app/apikey
                  </a>
                </p>
              </div>

              {geminiModalError && (
                <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                  {geminiModalError}
                </div>
              )}

              {geminiModalSuccess && (
                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  {geminiModalSuccess}
                </div>
              )}

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsGeminiModalOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmittingGemini}
                  className="text-xs bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isSubmittingGemini ? "Verifying with Gemini..." : "Verify & Save Key"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* OpenAI Connection Modal */}
        <Dialog open={isOpenAIModalOpen} onOpenChange={setIsOpenAIModalOpen}>
          <DialogContent className="sm:max-w-[460px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-purple-600" />
                Connect OpenAI API
              </DialogTitle>
              <DialogDescription>
                Provide your OpenAI API key to enable GPT-4o AI review replies, marketing post generator, and WhatsApp AI Concierge.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleConnectOpenAI} className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="openai-key" className="text-xs font-semibold">
                  OpenAI API Key <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="openai-key"
                  placeholder="sk-proj-..."
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  required
                  type="password"
                  className="text-xs font-mono"
                />
                <p className="text-[11px] text-muted-foreground">
                  Get your key from{" "}
                  <a
                    href="https://platform.openai.com/api-keys"
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline"
                  >
                    platform.openai.com/api-keys
                  </a>
                </p>
              </div>

              {openaiError && (
                <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                  {openaiError}
                </div>
              )}

              {openaiSuccess && (
                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  {openaiSuccess}
                </div>
              )}

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsOpenAIModalOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmittingOpenAI}
                  className="text-xs bg-purple-600 hover:bg-purple-700 text-white"
                >
                  {isSubmittingOpenAI ? "Verifying with OpenAI..." : "Verify & Connect OpenAI"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Supabase Connection Modal */}
        <Dialog open={isSupabaseModalOpen} onOpenChange={setIsSupabaseModalOpen}>
          <DialogContent className="sm:max-w-[480px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Database className="h-5 w-5 text-emerald-600" />
                Connect Supabase Database
              </DialogTitle>
              <DialogDescription>
                Connect your Supabase project for persistent cloud storage, review records, WhatsApp messages, and audit logs.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleConnectSupabase} className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="supabase-url" className="text-xs font-semibold">
                  Supabase Project URL <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="supabase-url"
                  placeholder="https://xyzcompany.supabase.co"
                  value={supabaseForm.url}
                  onChange={(e) => setSupabaseForm({ ...supabaseForm, url: e.target.value })}
                  required
                  className="text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="supabase-anon" className="text-xs font-semibold">
                  Supabase Anon (Public) Key <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="supabase-anon"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  value={supabaseForm.anonKey}
                  onChange={(e) => setSupabaseForm({ ...supabaseForm, anonKey: e.target.value })}
                  required
                  type="password"
                  className="text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="supabase-service" className="text-xs font-semibold">
                  Service Role Key <span className="text-muted-foreground font-normal">(Optional, for server operations)</span>
                </Label>
                <Input
                  id="supabase-service"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  value={supabaseForm.serviceRoleKey}
                  onChange={(e) => setSupabaseForm({ ...supabaseForm, serviceRoleKey: e.target.value })}
                  type="password"
                  className="text-xs font-mono"
                />
              </div>

              <p className="text-[11px] text-muted-foreground">
                Find your project credentials in{" "}
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary hover:underline"
                >
                  Supabase Dashboard &gt; Project Settings &gt; API
                </a>
              </p>

              {supabaseError && (
                <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                  {supabaseError}
                </div>
              )}

              {supabaseSuccess && (
                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  {supabaseSuccess}
                </div>
              )}

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsSupabaseModalOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmittingSupabase}
                  className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {isSubmittingSupabase ? "Verifying with Supabase..." : "Verify & Connect Supabase"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Cloudinary Connection Modal */}
        <Dialog open={isCloudinaryModalOpen} onOpenChange={setIsCloudinaryModalOpen}>
          <DialogContent className="sm:max-w-[460px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-indigo-600" />
                Connect Cloudinary Media Studio
              </DialogTitle>
              <DialogDescription>
                Configure Cloudinary to enable photo/video storage for Google Business Profile media posts and WhatsApp catalog items.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleConnectCloudinary} className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="cloudinary-cloud-name" className="text-xs font-semibold">
                  Cloud Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="cloudinary-cloud-name"
                  placeholder="e.g. dxyz1234"
                  value={cloudinaryForm.cloudName}
                  onChange={(e) => setCloudinaryForm({ ...cloudinaryForm, cloudName: e.target.value })}
                  required
                  className="text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cloudinary-api-key" className="text-xs font-semibold">
                  API Key <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="cloudinary-api-key"
                  placeholder="e.g. 192837465019283"
                  value={cloudinaryForm.apiKey}
                  onChange={(e) => setCloudinaryForm({ ...cloudinaryForm, apiKey: e.target.value })}
                  required
                  className="text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cloudinary-api-secret" className="text-xs font-semibold">
                  API Secret <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="cloudinary-api-secret"
                  placeholder="e.g. abcd_1234_efgh_5678"
                  value={cloudinaryForm.apiSecret}
                  onChange={(e) => setCloudinaryForm({ ...cloudinaryForm, apiSecret: e.target.value })}
                  required
                  type="password"
                  className="text-xs font-mono"
                />
              </div>

              {cloudinaryError && (
                <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                  {cloudinaryError}
                </div>
              )}

              {cloudinarySuccess && (
                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  {cloudinarySuccess}
                </div>
              )}

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCloudinaryModalOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmittingCloudinary}
                  className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  {isSubmittingCloudinary ? "Verifying with Cloudinary..." : "Verify & Save Credentials"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Google Business Profile Details */}
        <div className="border border-border bg-card rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <h2 className="font-semibold text-sm">Google Business Profile</h2>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSyncGBP}
                disabled={isSyncingGBP}
                className="text-xs h-7 gap-1"
              >
                <RefreshCw className={`h-3 w-3 ${isSyncingGBP ? "animate-spin" : ""}`} />
                {isSyncingGBP ? "Syncing..." : "Sync from Google"}
              </Button>
              <Button
                size="sm"
                onClick={() => setIsEditBizModalOpen(true)}
                className="text-xs h-7 gap-1 bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <Edit3 className="h-3 w-3" />
                Edit Profile
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            Your live Google Business Profile synchronized with this AI Local Business workspace.
          </p>

          <div className="p-4 rounded-xl bg-muted/30 border border-border/70 mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm text-foreground">{biz.name}</span>
                <span className="text-[10px] font-semibold bg-blue-600/15 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded-full border border-blue-600/30">
                  Verified Business Profile
                </span>
                {biz.reviewCount && biz.reviewCount > 0 ? (
                  <span className="text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30">
                    {biz.reviewCount} live reviews
                  </span>
                ) : (
                  <span className="text-[10px] font-semibold bg-sky-500/15 text-sky-700 dark:text-sky-400 px-2 py-0.5 rounded-full border border-sky-500/30">
                    New Profile · 0 reviews
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {biz.category || "Local Business"} {biz.location ? `• ${biz.location}` : ""}
              </p>
            </div>
            {biz.reviewCount && biz.reviewCount > 0 ? (
              <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg">
                <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                <span className="font-bold text-sm text-foreground">{biz.rating ? `${biz.rating} ★` : "0 ★"}</span>
                <span className="text-xs text-muted-foreground">({biz.reviewCount} reviews)</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 bg-sky-500/10 border border-sky-500/20 px-2.5 py-1 rounded-lg text-xs font-medium text-sky-700 dark:text-sky-300">
                New Profile · No reviews yet
              </div>
            )}
          </div>

          {/* If user manages multiple GMB profiles */}
          {locations.length > 1 && (
            <div className="mb-4 p-3.5 rounded-xl border border-blue-500/30 bg-blue-500/5 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5" />
                  All Authorized Google Business Profiles ({locations.length})
                </h4>
                <span className="text-[11px] text-muted-foreground">Click to switch active profile</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {locations.map((loc) => {
                  const isActive = loc.id === biz.id;
                  return (
                    <div
                      key={loc.id}
                      onClick={() => handleSwitchLocation(loc.id)}
                      className={`p-2.5 rounded-lg border text-xs cursor-pointer flex items-center justify-between transition-all ${
                        isActive
                          ? "border-blue-500 bg-blue-500/15 font-semibold text-blue-900 dark:text-blue-200"
                          : "border-border bg-card hover:bg-muted/40 text-foreground"
                      }`}
                    >
                      <div className="truncate pr-2">
                        <p className="truncate">{loc.name}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{loc.category} • {loc.location}</p>
                      </div>
                      <Badge variant={isActive ? "default" : "outline"} className="text-[10px] h-5">
                        {isActive ? "Active" : "Switch"}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            {[
              { label: "Active Business Name", value: biz.name },
              { label: "Category", value: biz.category || "Local Business" },
              { label: "Street Address", value: biz.address || "Not specified" },
              { label: "Phone Number", value: biz.phone || "Not specified" },
              { label: "Official Website", value: biz.website || "Not specified" },
              { label: "Connected Google Email", value: user?.email || biz.email || "Not connected" },
              { label: "Account Manager", value: user?.name || "Google Account Manager" },
              { label: "Location ID", value: biz.googleLocationId || "Not assigned" },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0"
              >
                <span className="text-xs text-muted-foreground">{item.label}</span>
                <span className="text-xs font-medium text-foreground max-w-[320px] truncate">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Google Review Funnel & Place ID Settings Card */}
        <div className="border border-border bg-card rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <Star className="h-4 w-4 fill-blue-500" />
              </div>
              <div>
                <h2 className="font-semibold text-sm">Google Review Funnel & Place ID</h2>
                <p className="text-xs text-muted-foreground">
                  Google-compliant review funnel, Place ID link generator, quick tags, and auto-reply mode.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              onClick={handleSaveFunnelSettings}
              className="text-xs h-7 bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Funnel Settings
            </Button>
          </div>

          {funnelSaveNotice && (
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/25 rounded-lg text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span>{funnelSaveNotice}</span>
            </div>
          )}

          {/* Place ID & Google Review Link */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="place-id-input" className="text-xs font-semibold">
                  Google Place ID
                </Label>
                <button
                  type="button"
                  onClick={() => {
                    setPlaceSearchQuery(`${biz.name} ${biz.location || "Ahmedabad"}`);
                    setIsFindPlaceModalOpen(true);
                  }}
                  className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-semibold"
                >
                  <Search className="h-3 w-3" />
                  Find my Place ID
                </button>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  id="place-id-input"
                  value={placeId}
                  onChange={(e) => {
                    setPlaceId(e.target.value);
                    setReviewLink(`https://search.google.com/local/writereview?placeid=${e.target.value.trim()}`);
                  }}
                  placeholder="ChIJ..."
                  className="text-xs font-mono"
                />
              </div>
              <p className="text-[10px] text-muted-foreground">
                Official Google Maps identifier used to construct direct review URLs.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Generated Google Review Link</Label>
              <div className="flex items-center gap-1.5">
                <Input
                  readOnly
                  value={reviewLink}
                  className="text-xs font-mono bg-muted/40 select-all"
                />
                <Button
                  size="sm"
                  variant="outline"
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(reviewLink);
                    setCopiedLink(true);
                    setTimeout(() => setCopiedLink(false), 2000);
                  }}
                  className="text-xs h-9 px-2.5 shrink-0"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
                <a
                  href={reviewLink}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 px-2.5 inline-flex items-center justify-center rounded-lg border border-border bg-card hover:bg-muted text-xs shrink-0"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Format: <code>https://search.google.com/local/writereview?placeid=...</code>
              </p>
            </div>
          </div>

          {/* Public Funnel Page URL */}
          <div className="p-3 rounded-lg bg-blue-500/5 border border-blue-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-blue-900 dark:text-blue-200">
                Public Review Page (No login required)
              </p>
              <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                /review/{biz.slug || "radha-krishna-marketing"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/review/${biz.slug || "radha-krishna-marketing"}`}
                target="_blank"
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 transition-all"
              >
                <span>Preview Page</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {/* Quick-Tag Chips Editor */}
          <div className="space-y-2 pt-1 border-t border-border/50">
            <Label className="text-xs font-semibold block">
              Quick-Tag Chips (Custom tags for customer review suggestions)
            </Label>
            <div className="flex flex-wrap gap-2">
              {quickTags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs px-2.5 py-1 rounded-full bg-muted font-medium text-foreground border border-border flex items-center gap-1.5"
                >
                  <Tag className="h-3 w-3 text-muted-foreground" />
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveQuickTag(tag)}
                    className="text-muted-foreground hover:text-destructive p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2 max-w-sm pt-1">
              <Input
                placeholder="Add tag (e.g. Great price, Clean)..."
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddQuickTag();
                  }
                }}
                className="text-xs h-8"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleAddQuickTag}
                className="text-xs h-8"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add
              </Button>
            </div>
          </div>

          {/* Auto-Reply Mode Setting */}
          <div className="space-y-2 pt-2 border-t border-border/50">
            <Label className="text-xs font-semibold block">Auto-Reply Mode on Google</Label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label
                className={`p-3 rounded-xl border text-xs cursor-pointer flex items-start gap-2.5 transition-all ${
                  autoReplyMode === "manual"
                    ? "border-blue-500 bg-blue-500/10 font-semibold"
                    : "border-border bg-card hover:bg-muted/40"
                }`}
              >
                <input
                  type="radio"
                  name="autoReplyMode"
                  value="manual"
                  checked={autoReplyMode === "manual"}
                  onChange={() => setAutoReplyMode("manual")}
                  className="mt-0.5 text-blue-600"
                />
                <div>
                  <p className="font-semibold text-foreground">Manual Mode</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 font-normal">
                    Generate replies with AI on-demand and edit or post manually.
                  </p>
                </div>
              </label>

              <label
                className={`p-3 rounded-xl border text-xs cursor-pointer flex items-start gap-2.5 transition-all ${
                  autoReplyMode === "approve"
                    ? "border-blue-500 bg-blue-500/10 font-semibold"
                    : "border-border bg-card hover:bg-muted/40"
                }`}
              >
                <input
                  type="radio"
                  name="autoReplyMode"
                  value="approve"
                  checked={autoReplyMode === "approve"}
                  onChange={() => setAutoReplyMode("approve")}
                  className="mt-0.5 text-blue-600"
                />
                <div>
                  <p className="font-semibold text-foreground">Approve-First (Recommended)</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 font-normal">
                    AI crafts replies automatically and places them in queue for 1-click review.
                  </p>
                </div>
              </label>

              <label
                className={`p-3 rounded-xl border text-xs cursor-pointer flex items-start gap-2.5 transition-all ${
                  autoReplyMode === "auto"
                    ? "border-blue-500 bg-blue-500/10 font-semibold"
                    : "border-border bg-card hover:bg-muted/40"
                }`}
              >
                <input
                  type="radio"
                  name="autoReplyMode"
                  value="auto"
                  checked={autoReplyMode === "auto"}
                  onChange={() => setAutoReplyMode("auto")}
                  className="mt-0.5 text-blue-600"
                />
                <div>
                  <p className="font-semibold text-foreground">Auto-Post Directly</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 font-normal">
                    Automatically publishes AI responses to Google via GBP API every 30 minutes.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Find My Place ID Dialog (Places API New) */}
        <Dialog open={isFindPlaceModalOpen} onOpenChange={setIsFindPlaceModalOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Search className="h-5 w-5 text-blue-600" />
                Find Google Place ID
              </DialogTitle>
              <DialogDescription>
                Search Google Places API (New) to locate your official business profile and fetch your permanent Google Place ID.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSearchPlaces} className="space-y-4 py-2">
              <div className="flex items-center gap-2">
                <Input
                  value={placeSearchQuery}
                  onChange={(e) => setPlaceSearchQuery(e.target.value)}
                  placeholder="Enter business name and city (e.g. Radha Krishna Marketing Ahmedabad)..."
                  className="text-xs"
                  required
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSearchingPlaces}
                  className="text-xs bg-blue-600 hover:bg-blue-700 text-white shrink-0"
                >
                  {isSearchingPlaces ? "Searching..." : "Search"}
                </Button>
              </div>

              {searchPlaceError && (
                <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                  {searchPlaceError}
                </div>
              )}

              {/* Search Results List */}
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {placeSearchResults.map((place) => (
                  <div
                    key={place.id}
                    className="p-3 rounded-xl border border-border bg-card hover:border-blue-500/50 hover:bg-blue-500/5 transition-all flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-foreground">{place.name}</p>
                      <p className="text-[11px] text-muted-foreground">{place.formattedAddress}</p>
                      <div className="flex items-center gap-2 pt-0.5 text-[10px]">
                        <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-foreground">
                          ID: {place.id}
                        </span>
                        {place.rating > 0 && (
                          <span className="text-amber-500 font-bold">
                            {place.rating} ★ ({place.userRatingCount})
                          </span>
                        )}
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleSelectPlace(place)}
                      className="text-xs h-7 shrink-0 bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Select
                    </Button>
                  </div>
                ))}
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsFindPlaceModalOpen(false)}
                  className="text-xs"
                >
                  Close
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit Business Profile Dialog */}
        <Dialog open={isEditBizModalOpen} onOpenChange={setIsEditBizModalOpen}>
          <DialogContent className="sm:max-w-[480px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                Edit Google Business Profile
              </DialogTitle>
              <DialogDescription>
                Update your business identity, category, phone, and address details.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveBusiness} className="space-y-3.5 py-2">
              <div className="space-y-1">
                <Label htmlFor="biz-name" className="text-xs font-semibold">Business Name</Label>
                <Input
                  id="biz-name"
                  value={bizForm.name}
                  onChange={(e) => setBizForm({ ...bizForm, name: e.target.value })}
                  required
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="biz-category" className="text-xs font-semibold">Category</Label>
                <Input
                  id="biz-category"
                  value={bizForm.category}
                  onChange={(e) => setBizForm({ ...bizForm, category: e.target.value })}
                  required
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="biz-loc" className="text-xs font-semibold">City / Region</Label>
                  <Input
                    id="biz-loc"
                    value={bizForm.location}
                    onChange={(e) => setBizForm({ ...bizForm, location: e.target.value })}
                    required
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="biz-phone" className="text-xs font-semibold">Phone Number</Label>
                  <Input
                    id="biz-phone"
                    value={bizForm.phone}
                    onChange={(e) => setBizForm({ ...bizForm, phone: e.target.value })}
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="biz-addr" className="text-xs font-semibold">Full Address</Label>
                <Input
                  id="biz-addr"
                  value={bizForm.address}
                  onChange={(e) => setBizForm({ ...bizForm, address: e.target.value })}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="biz-web" className="text-xs font-semibold">Website</Label>
                <Input
                  id="biz-web"
                  value={bizForm.website}
                  onChange={(e) => setBizForm({ ...bizForm, website: e.target.value })}
                  className="text-xs"
                />
              </div>

              {bizNotice && (
                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  {bizNotice}
                </div>
              )}

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditBizModalOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSavingBiz}
                  className="text-xs bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  {isSavingBiz ? "Saving..." : "Save Business Profile"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
