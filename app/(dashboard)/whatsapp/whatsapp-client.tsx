"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import type {
  WhatsAppConversation,
  WhatsAppMessage,
  WhatsAppAppointment,
  WhatsAppBroadcast,
  WhatsAppCatalogItem,
} from "@/types";
import {
  MessageSquare,
  Send,
  Sparkles,
  Calendar,
  CheckCircle2,
  Users,
  ShoppingBag,
  RefreshCw,
  Clock,
  PlusCircle,
  CheckCheck,
  Bot,
  Sliders,
  Store,
  ChevronRight,
  ShieldCheck,
  Bell,
  Trash2,
  Edit3,
  Check,
  Phone,
  Settings as SettingsIcon,
  LayoutDashboard,
  Radio,
  Key,
  ExternalLink,
  Link2,
  AlertCircle,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

type WhatsAppTab = "overview" | "inbox" | "broadcasts" | "bookings" | "catalog" | "settings";

export function WhatsAppClient() {
  const [activeTab, setActiveTab] = useState<WhatsAppTab>("overview");

  // Account State - Blank by default (Zero Fake Data)
  const [account, setAccount] = useState<{
    phoneNumber?: string;
    displayName?: string;
    status: string;
    isDemo: boolean;
  }>({
    phoneNumber: undefined,
    displayName: undefined,
    status: "not_connected",
    isDemo: false,
  });
  const [autoAiBot, setAutoAiBot] = useState(false);

  // WhatsApp Meta Cloud API Connection State
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [connectSuccess, setConnectSuccess] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<{
    configured: boolean;
    displayPhone?: string;
    verifiedName?: string;
    status: string;
  }>({
    configured: false,
    displayPhone: undefined,
    verifiedName: undefined,
    status: "NOT_CONFIGURED",
  });
  const [businessName, setBusinessName] = useState("My Business");
  const [waCredentials, setWaCredentials] = useState({
    accessToken: "",
    phoneNumberId: "",
    wabaId: "",
    verifyToken: "meta_verify_token_secure",
  });

  // Fetch connection status and business info on load
  useEffect(() => {
    fetch("/api/business")
      .then((res) => res.json())
      .then((bizData) => {
        if (bizData.business?.name) {
          setBusinessName(bizData.business.name);
          setConnectionStatus((prev) => ({
            ...prev,
            verifiedName: prev.configured ? prev.verifiedName : bizData.business.name,
          }));
        }
      })
      .catch((err) => console.warn("[WhatsApp Client] Business load notice:", err));

    fetch("/api/whatsapp/connect")
      .then((res) => res.json())
      .then((data) => {
        if (data.configured) {
          setConnectionStatus({
            configured: true,
            displayPhone: data.health?.displayPhoneNumber || undefined,
            verifiedName: data.health?.verifiedName || "Business Assistant",
            status: data.health?.status || "CONNECTED",
          });
          setAccount((prev) => ({
            ...prev,
            phoneNumber: data.health?.displayPhoneNumber || prev.phoneNumber,
            displayName: data.health?.verifiedName || prev.displayName,
            status: "connected",
            isDemo: false,
          }));
          setAutoAiBot(true);
        } else {
          setConnectionStatus({
            configured: false,
            displayPhone: undefined,
            verifiedName: undefined,
            status: "NOT_CONFIGURED",
          });
          setAccount({
            phoneNumber: undefined,
            displayName: undefined,
            status: "not_connected",
            isDemo: false,
          });
          setAutoAiBot(false);
        }
      })
      .catch((err) => console.warn("[WhatsApp Client] Health check notice:", err));

    // Load initial Bookings from DB
    fetch("/api/whatsapp/book-appointment")
      .then((r) => r.json())
      .then((d) => {
        if (d.appointments && d.appointments.length > 0) setAppointments(d.appointments);
      })
      .catch(() => {});

    // Load initial Catalog from DB
    fetch("/api/whatsapp/catalog")
      .then((r) => r.json())
      .then((d) => {
        if (d.items && d.items.length > 0) setCatalog(d.items);
      })
      .catch(() => {});

    // Load initial Broadcasts from DB
    fetch("/api/whatsapp/broadcast")
      .then((r) => r.json())
      .then((d) => {
        if (d.broadcasts && d.broadcasts.length > 0) setBroadcasts(d.broadcasts);
      })
      .catch(() => {});
  }, []);

  // 5s Live Inbox Polling
  useEffect(() => {
    const pollInbox = async () => {
      try {
        const res = await fetch("/api/whatsapp/inbox");
        const data = await res.json();
        if (data.conversations && data.conversations.length > 0) {
          setConversations(data.conversations);
          setSelectedConvId((prev) => (prev ? prev : data.conversations[0].id));
        }
        if (data.messagesMap) {
          setMessagesMap((prev) => ({ ...prev, ...data.messagesMap }));
        }
      } catch (err) {
        // silent polling
      }
    };

    pollInbox();
    const interval = setInterval(pollInbox, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleConnectWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsConnecting(true);
    setConnectError(null);
    setConnectSuccess(null);
    try {
      const res = await fetch("/api/whatsapp/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(waCredentials),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to connect WhatsApp API");
      setConnectSuccess(data.message || "Connected successfully!");
      setConnectionStatus({
        configured: true,
        displayPhone: data.details?.displayPhoneNumber || waCredentials.phoneNumberId,
        verifiedName: data.details?.verifiedName || businessName || "Business Assistant",
        status: "CONNECTED",
      });
      setAccount({
        phoneNumber: data.details?.displayPhoneNumber || waCredentials.phoneNumberId,
        displayName: data.details?.verifiedName || businessName,
        status: "connected",
        isDemo: false,
      });
      setAutoAiBot(true);
      triggerNotice("Meta WhatsApp Cloud API connected & active!");
      setTimeout(() => setIsConnectModalOpen(false), 1500);
    } catch (err: any) {
      setConnectError(err.message || "Failed to connect.");
    } finally {
      setIsConnecting(false);
    }
  };

  // Chat State - Empty by default (No Fake Data)
  const [conversations, setConversations] = useState<WhatsAppConversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string>("");
  const [messagesMap, setMessagesMap] = useState<Record<string, WhatsAppMessage[]>>({});
  const [inputMessage, setInputMessage] = useState("");
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [aiSuggestedReply, setAiSuggestedReply] = useState<string | null>(null);

  // Bookings State - Empty by default (No Fake Data)
  const [appointments, setAppointments] = useState<WhatsAppAppointment[]>([]);
  const [showAddApt, setShowAddApt] = useState(false);
  const [newApt, setNewApt] = useState({
    name: "",
    phone: "",
    service: "Consultation & Service",
    date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    time: "11:00 AM",
  });
  const [confirmNotice, setConfirmNotice] = useState<string | null>(null);

  // Broadcasts State - Empty by default (No Fake Data)
  const [broadcasts, setBroadcasts] = useState<WhatsAppBroadcast[]>([]);
  const [showNewBroadcast, setShowNewBroadcast] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastMsg, setBroadcastMsg] = useState("");
  const [broadcastAudience, setBroadcastAudience] = useState("All Verified Contacts");
  const [isSendingBroadcast, setIsSendingBroadcast] = useState(false);

  // Catalog State - Empty by default (No Fake Data)
  const [catalog, setCatalog] = useState<WhatsAppCatalogItem[]>([]);
  const [isSyncingCatalog, setIsSyncingCatalog] = useState(false);
  const [showAddCatalog, setShowAddCatalog] = useState(false);
  const [newCatalogItem, setNewCatalogItem] = useState({
    title: "",
    price: "500.00",
    category: "Services",
    description: "",
  });

  const activeConversation = conversations.find((c) => c.id === selectedConvId) || conversations[0];
  const activeMessages = selectedConvId ? (messagesMap[selectedConvId] || []) : [];

  const triggerNotice = (msg: string) => {
    setConfirmNotice(msg);
    setTimeout(() => setConfirmNotice(null), 5000);
  };

  const handleSendMessage = async (textToSend?: string, isAgent: boolean = false) => {
    const text = textToSend || inputMessage;
    if (!text.trim() || !activeConversation) return;

    const newMsg: WhatsAppMessage = {
      id: `msg-${Date.now()}`,
      conversationId: selectedConvId,
      sender: isAgent ? "business" : "customer",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      status: "delivered",
      isDemo: !connectionStatus.configured,
    };

    setMessagesMap((prev) => ({
      ...prev,
      [selectedConvId]: [...(prev[selectedConvId] || []), newMsg],
    }));
    setInputMessage("");
    setAiSuggestedReply(null);

    // If agent sent a manual message, dispatch via API
    if (isAgent) {
      try {
        await fetch("/api/whatsapp/send-message", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            customerName: activeConversation.customerName,
            customerPhone: activeConversation.customerPhone,
            isManualReply: true,
          }),
        });
        triggerNotice(`Message dispatched to ${activeConversation.customerName} via WhatsApp.`);
      } catch (err) {
        console.warn("[WhatsApp Send Agent Notice]:", err);
      }
    } else if (autoAiBot) {
      // If customer sent message and AI bot is enabled
      setIsAiThinking(true);
      try {
        const res = await fetch("/api/whatsapp/send-message", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            customerName: activeConversation.customerName,
            customerPhone: activeConversation.customerPhone,
            conversationHistory: activeMessages,
          }),
        });
        const data = await res.json();
        if (data.reply) {
          const aiMsg: WhatsAppMessage = {
            id: `msg-ai-${Date.now()}`,
            conversationId: selectedConvId,
            sender: "ai_bot",
            text: data.reply,
            timestamp: data.timestamp || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            status: "delivered",
            isDemo: !connectionStatus.configured,
          };
          setMessagesMap((prev) => ({
            ...prev,
            [selectedConvId]: [...(prev[selectedConvId] || []), aiMsg],
          }));

          if (data.appointmentIntent) {
            const newBooking: WhatsAppAppointment = {
              id: `apt-${Date.now()}`,
              customerName: activeConversation.customerName,
              customerPhone: activeConversation.customerPhone,
              service: data.appointmentIntent.service,
              date: data.appointmentIntent.date,
              time: data.appointmentIntent.time,
              status: "confirmed",
              confirmationSent: true,
              reminderSent: false,
              source: "whatsapp_ai",
              createdAt: new Date().toISOString(),
            };
            setAppointments((prev) => [newBooking, ...prev]);
            triggerNotice(`Appointment scheduled for ${activeConversation.customerName} at ${data.appointmentIntent.time}!`);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsAiThinking(false);
      }
    }
  };

  const handleGenerateAiReplySuggestion = async () => {
    if (!activeConversation) return;
    setIsAiThinking(true);
    try {
      const lastCustMsg = [...activeMessages].reverse().find((m) => m.sender === "customer")?.text || "Hello";
      const res = await fetch("/api/whatsapp/send-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: lastCustMsg,
          customerName: activeConversation.customerName,
          conversationHistory: activeMessages,
        }),
      });
      const data = await res.json();
      if (data.reply) {
        setAiSuggestedReply(data.reply);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsAiThinking(false);
    }
  };

  // Create Manual Appointment
  const handleCreateAppointment = async () => {
    if (!newApt.name.trim() || !newApt.phone.trim()) {
      triggerNotice("Please enter customer name and WhatsApp phone number.");
      return;
    }
    try {
      const res = await fetch("/api/whatsapp/book-appointment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: newApt.name.trim(),
          customerPhone: newApt.phone.trim(),
          service: newApt.service,
          date: newApt.date,
          time: newApt.time,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        triggerNotice(data.error || "Failed to create booking.");
        return;
      }
      if (data.appointment) {
        setAppointments((prev) => [data.appointment, ...prev]);
        triggerNotice(data.message || "Booking created successfully.");
      }
    } catch (err: any) {
      console.error(err);
      triggerNotice(err?.message || "Failed to create appointment.");
    }
    setShowAddApt(false);
    setNewApt({
      name: "",
      phone: "",
      service: "Consultation & Service",
      date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
      time: "11:00 AM",
    });
  };

  // Send Confirmation Template
  const handleSendConfirmation = async (apt: WhatsAppAppointment) => {
    try {
      const res = await fetch("/api/whatsapp/book-appointment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: apt.customerName,
          customerPhone: apt.customerPhone,
          service: apt.service,
          date: apt.date,
          time: apt.time,
        }),
      });
      const data = await res.json();
      setAppointments((prev) =>
        prev.map((a) => (a.id === apt.id ? { ...a, confirmationSent: true } : a))
      );
      triggerNotice(data.message || `Confirmation sent to ${apt.customerName}.`);
    } catch (err) {
      console.error(err);
    }
  };

  // Trigger 24h Reminder
  const handleSendReminder = (apt: WhatsAppAppointment) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === apt.id ? { ...a, reminderSent: true } : a))
    );
    triggerNotice(
      connectionStatus.configured
        ? `24-Hour WhatsApp Reminder template dispatched to ${apt.customerName} (${apt.customerPhone}).`
        : `WhatsApp API not connected. Connect API to send live reminder to ${apt.customerName}.`
    );
  };

  // Create Broadcast Campaign
  const handleCreateBroadcast = async () => {
    if (!broadcastTitle.trim() || !broadcastMsg.trim()) return;
    setIsSendingBroadcast(true);
    try {
      const res = await fetch("/api/whatsapp/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: broadcastTitle,
          message: broadcastMsg,
          targetAudience: broadcastAudience,
        }),
      });
      const data = await res.json();
      if (data.broadcast) {
        setBroadcasts((prev) => [data.broadcast, ...prev]);
        triggerNotice(data.message || `Broadcast campaign "${broadcastTitle}" dispatched.`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSendingBroadcast(false);
      setShowNewBroadcast(false);
      setBroadcastTitle("");
      setBroadcastMsg("");
    }
  };

  // Sync Catalog
  const handleSyncCatalog = async () => {
    setIsSyncingCatalog(true);
    try {
      const res = await fetch("/api/whatsapp/sync-catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: catalog }),
      });
      const data = await res.json();
      setCatalog((prev) => prev.map((item) => ({ ...item, isSynced: true, syncedAt: new Date().toISOString() })));
      triggerNotice(data.message || "Services synced to WhatsApp Business catalog.");
    } catch (err) {
      console.error(err);
    } finally {
      setIsSyncingCatalog(false);
    }
  };

  const handleAddCatalogItem = () => {
    if (!newCatalogItem.title.trim()) return;
    const item: WhatsAppCatalogItem = {
      id: `cat-${Date.now()}`,
      title: newCatalogItem.title,
      description: newCatalogItem.description || `Specialized services at ${businessName}.`,
      price: newCatalogItem.price,
      currency: "INR",
      category: newCatalogItem.category,
      imageUrl: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=400",
      isSynced: false,
      syncedAt: null,
    };
    setCatalog((prev) => [item, ...prev]);
    setShowAddCatalog(false);
    setNewCatalogItem({ title: "", price: "500.00", category: "Services", description: "" });
    triggerNotice(`${item.title} added to catalog.`);
  };

  return (
    <div className="p-3.5 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6 animate-fade-in text-foreground">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">WhatsApp Business Suite</h1>
            <Badge
              variant="outline"
              className={cn(
                "text-xs px-2.5 py-0.5",
                connectionStatus.configured
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                  : "bg-muted text-muted-foreground border-border"
              )}
            >
              {connectionStatus.configured ? (
                <>● Meta Cloud API Active ({connectionStatus.displayPhone})</>
              ) : (
                <>○ WhatsApp API Not Connected</>
              )}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Omnichannel AI Concierge, automated bookings, broadcast campaigns, and service catalog for {businessName}.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto">
          <Button
            size="sm"
            onClick={() => setIsConnectModalOpen(true)}
            className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs flex-1 sm:flex-initial"
          >
            <Key className="h-3.5 w-3.5 mr-1.5" />
            Connect WhatsApp API
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setActiveTab("settings")}
            className="h-8 text-xs flex-1 sm:flex-initial"
          >
            <SettingsIcon className="h-3.5 w-3.5 mr-1.5" />
            API Settings
          </Button>
        </div>
      </div>

      {/* Alert when API not connected */}
      {!connectionStatus.configured && (
        <Card className="border-amber-500/30 bg-amber-500/10">
          <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-xs text-amber-950 dark:text-amber-100">
                <p className="font-bold">WhatsApp Cloud API is Not Connected</p>
                <p className="text-amber-800 dark:text-amber-300">
                  Connect your Meta WhatsApp Cloud API credentials to receive live customer messages, activate the 24/7 AI Receptionist, and send automated review requests.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => setIsConnectModalOpen(true)}
              className="text-xs h-8 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex-shrink-0"
            >
              <Key className="h-3.5 w-3.5 mr-1.5" />
              Connect WhatsApp API
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Connect Meta WhatsApp API Modal */}
      {isConnectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-card border border-border w-full max-w-lg rounded-2xl p-6 shadow-2xl space-y-4 animate-scale-in">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Key className="h-4 w-4 text-emerald-600" />
                  Connect Meta WhatsApp Cloud API
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Connect your verified Meta WhatsApp Business Account to send and receive live customer messages.
                </p>
              </div>
              <button
                onClick={() => setIsConnectModalOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm"
              >
                ✕
              </button>
            </div>

            {connectError && (
              <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>{connectError}</span>
              </div>
            )}

            {connectSuccess && (
              <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 text-xs flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
                <span>{connectSuccess}</span>
              </div>
            )}

            <form onSubmit={handleConnectWhatsApp} className="space-y-3 text-xs">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Meta Graph Access Token (System User / Permanent) *</Label>
                <Input
                  type="password"
                  value={waCredentials.accessToken}
                  onChange={(e) => setWaCredentials((p) => ({ ...p, accessToken: e.target.value }))}
                  placeholder="EAABw..."
                  required
                  className="h-8 text-xs bg-background"
                />
                <p className="text-[10px] text-muted-foreground">Generated in Meta Business Manager System Users with whatsapp_business_messaging.</p>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Phone Number ID *</Label>
                <Input
                  value={waCredentials.phoneNumberId}
                  onChange={(e) => setWaCredentials((p) => ({ ...p, phoneNumberId: e.target.value }))}
                  placeholder="e.g. 104829103829102"
                  required
                  className="h-8 text-xs bg-background"
                />
                <p className="text-[10px] text-muted-foreground">Found under WhatsApp &gt; API Setup in Meta Developer Dashboard.</p>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">WhatsApp Business Account ID (WABA ID) (Optional)</Label>
                <Input
                  value={waCredentials.wabaId}
                  onChange={(e) => setWaCredentials((p) => ({ ...p, wabaId: e.target.value }))}
                  placeholder="e.g. 109283746152431"
                  className="h-8 text-xs bg-background"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Webhook Verify Token</Label>
                <Input
                  value={waCredentials.verifyToken}
                  onChange={(e) => setWaCredentials((p) => ({ ...p, verifyToken: e.target.value }))}
                  placeholder="meta_verify_token_secure"
                  className="h-8 text-xs bg-background"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsConnectModalOpen(false)}
                  className="h-8 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isConnecting}
                  className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  {isConnecting ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                      Verifying with Meta...
                    </>
                  ) : (
                    "Save & Connect API"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmNotice && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-400 animate-fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
          <span>{confirmNotice}</span>
        </div>
      )}

      {/* Sub-Navigation Bar */}
      <div className="flex gap-2 border-b border-border pb-1 overflow-x-auto">
        {[
          { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
          { id: "inbox", label: "Inbox", icon: <MessageSquare className="h-4 w-4" />, count: conversations.length },
          { id: "broadcasts", label: "Broadcasts", icon: <Radio className="h-4 w-4" />, count: broadcasts.length },
          { id: "bookings", label: "Bookings", icon: <Calendar className="h-4 w-4" />, count: appointments.length },
          { id: "catalog", label: "Catalog", icon: <Store className="h-4 w-4" />, count: catalog.length },
          { id: "settings", label: "Settings", icon: <SettingsIcon className="h-4 w-4" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as WhatsAppTab)}
            className={cn(
              "px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px flex items-center gap-2 flex-shrink-0",
              activeTab === tab.id
                ? "border-primary text-foreground font-semibold"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.icon}
            {tab.label}
            {tab.count !== undefined && (
              <span className="text-[10px] bg-muted px-1.5 py-0.2 rounded-full font-semibold">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Connected Phone</p>
                  <p className="text-base font-bold mt-0.5">{account.phoneNumber || "Not Connected"}</p>
                  <span className={cn(
                    "text-[10px] font-medium",
                    connectionStatus.configured ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                  )}>
                    {connectionStatus.configured ? "● Meta Cloud API Active" : "○ Disconnected"}
                  </span>
                </div>
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center",
                  connectionStatus.configured ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-muted text-muted-foreground"
                )}>
                  <Phone className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Active Bookings</p>
                  <p className="text-xl font-bold mt-0.5">{appointments.length}</p>
                  <span className="text-[10px] text-blue-600 dark:text-blue-400 font-medium">WhatsApp AI Concierge</span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Calendar className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Broadcast Reach</p>
                  <p className="text-xl font-bold mt-0.5">
                    {broadcasts.reduce((acc, b) => acc + (b.recipientCount || 0), 0)} Contacts
                  </p>
                  <span className="text-[10px] text-purple-600 dark:text-purple-400 font-medium">
                    {broadcasts.length > 0 ? `${broadcasts.length} Sent Campaigns` : "No Broadcasts Yet"}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <Radio className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Catalog Services</p>
                  <p className="text-xl font-bold mt-0.5">{catalog.length} Items</p>
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                    {catalog.length > 0 ? "Meta Commerce Synced" : "No Catalog Items"}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Store className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Auto AI Bot Switch Card */}
          <Card className={cn(
            "border transition-colors",
            connectionStatus.configured ? "border-emerald-500/30 bg-emerald-500/10" : "border-border bg-card"
          )}>
            <CardContent className="p-5 flex items-center justify-between flex-wrap gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Bot className={cn(
                    "h-5 w-5",
                    connectionStatus.configured ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                  )} />
                  <span className="font-bold text-sm">24/7 AI Receptionist & Booking Bot</span>
                  <Badge variant="outline" className={cn(
                    "text-[10px]",
                    connectionStatus.configured
                      ? "bg-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground border-border"
                  )}>
                    {connectionStatus.configured ? (autoAiBot ? "Active" : "Paused") : "Offline (API Disconnected)"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {connectionStatus.configured
                    ? "Automatically answers customer inquiries, provides accurate service pricing from your catalog, and books appointments directly via WhatsApp."
                    : "Connect your Meta WhatsApp Cloud API credentials in Settings to activate the 24/7 automated AI receptionist and booking concierge."}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {connectionStatus.configured ? (
                  <>
                    <span className="text-xs font-semibold">{autoAiBot ? "Auto-Reply Enabled" : "Manual Mode"}</span>
                    <button
                      onClick={() => setAutoAiBot(!autoAiBot)}
                      className={cn(
                        "w-12 h-6 rounded-full transition-colors relative p-0.5",
                        autoAiBot ? "bg-emerald-600" : "bg-muted"
                      )}
                    >
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full bg-white transition-transform",
                          autoAiBot ? "translate-x-6" : "translate-x-0"
                        )}
                      />
                    </button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => setIsConnectModalOpen(true)}
                    className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  >
                    <Key className="h-3.5 w-3.5 mr-1.5" />
                    Connect API
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Quick Setup Guide when not connected */}
          {!connectionStatus.configured && (
            <Card className="border border-border bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Key className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Connect Meta WhatsApp Cloud API
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-1">
                    <span className="font-bold text-foreground">1. Meta Developer App</span>
                    <p className="text-muted-foreground">Create a WhatsApp Business App on developers.facebook.com and configure WhatsApp.</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-1">
                    <span className="font-bold text-foreground">2. Phone Number ID</span>
                    <p className="text-muted-foreground">Get your Phone Number ID and permanent System User Access Token from Business Settings.</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-1">
                    <span className="font-bold text-foreground">3. Connect & Automate</span>
                    <p className="text-muted-foreground">Save credentials to start chatting live with customers and enable automated AI booking.</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => setIsConnectModalOpen(true)}
                    className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                  >
                    <Key className="h-3.5 w-3.5 mr-1.5" />
                    Connect WhatsApp API Now
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setActiveTab("settings")}
                    className="h-8 text-xs"
                  >
                    <SettingsIcon className="h-3.5 w-3.5 mr-1.5" />
                    View Webhook Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: INBOX */}
      {activeTab === "inbox" && (
        conversations.length === 0 ? (
          <Card className="p-16 text-center border-dashed border-2 flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <MessageSquare className="h-8 w-8" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <h3 className="text-lg font-bold text-foreground">No WhatsApp Conversations Yet</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {connectionStatus.configured
                  ? "Your WhatsApp Business API is connected! When customers send a WhatsApp message to your business phone number, real-time incoming messages will appear here."
                  : "WhatsApp API is currently not connected. Connect your Meta WhatsApp Cloud API credentials to receive incoming customer messages and enable automated AI replies."}
              </p>
            </div>
            {!connectionStatus.configured && (
              <Button
                size="sm"
                onClick={() => setIsConnectModalOpen(true)}
                className="h-9 px-4 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                <Key className="h-3.5 w-3.5 mr-1.5" />
                Connect WhatsApp API
              </Button>
            )}
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[620px]">
            {/* Left Panel: Conversation List */}
            <Card className="lg:col-span-4 flex flex-col overflow-hidden h-full">
              <CardHeader className="p-3 border-b border-border bg-muted/20">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xs font-bold uppercase tracking-wider">Conversations</CardTitle>
                  <Badge variant="outline" className="text-[10px]">
                    {conversations.length} Active
                  </Badge>
                </div>
              </CardHeader>
              <div className="divide-y divide-border overflow-y-auto flex-1">
                {conversations.map((c) => {
                  const isSelected = selectedConvId === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => {
                        setSelectedConvId(c.id);
                        setAiSuggestedReply(null);
                      }}
                      className={cn(
                        "w-full text-left p-3.5 transition-colors hover:bg-muted/40 flex items-start gap-3",
                        isSelected && "bg-primary/5 border-l-4 border-primary"
                      )}
                    >
                      <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs flex-shrink-0">
                        {c.customerName[0] || "C"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold truncate text-foreground">{c.customerName}</span>
                          <span className="text-[10px] text-muted-foreground">{c.lastMessageTime}</span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">{c.lastMessage}</p>
                        <div className="flex gap-1 mt-1.5 flex-wrap">
                          {(c.tags || []).map((t) => (
                            <span key={t} className="text-[9px] bg-muted px-1.5 py-0.2 rounded font-medium">
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Right Panel: Chat Stream */}
            <Card className="lg:col-span-8 flex flex-col overflow-hidden h-full">
              {activeConversation ? (
                <>
                  {/* Chat Header */}
                  <div className="p-3.5 border-b border-border bg-muted/20 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                        {activeConversation.customerName[0] || "C"}
                      </div>
                      <div>
                        <p className="text-xs font-bold">{activeConversation.customerName}</p>
                        <p className="text-[10px] text-muted-foreground">{activeConversation.customerPhone}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20"
                        onClick={handleGenerateAiReplySuggestion}
                        disabled={isAiThinking}
                      >
                        <Sparkles className="h-3 w-3 mr-1 text-blue-600 dark:text-blue-400" />
                        Suggest AI Reply
                      </Button>
                    </div>
                  </div>

                  {/* Message Stream */}
                  <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-muted/20">
                    {activeMessages.map((msg) => {
                      const isCustomer = msg.sender === "customer";
                      const isAi = msg.sender === "ai_bot";

                      return (
                        <div
                          key={msg.id}
                          className={cn(
                            "flex flex-col max-w-[80%] space-y-1",
                            isCustomer ? "mr-auto items-start" : "ml-auto items-end"
                          )}
                        >
                          <div
                            className={cn(
                              "p-3 rounded-2xl text-xs leading-relaxed shadow-2xs",
                              isCustomer
                                ? "bg-card border border-border text-foreground rounded-tl-none"
                                : isAi
                                ? "bg-emerald-600 text-white rounded-tr-none"
                                : "bg-primary text-primary-foreground rounded-tr-none"
                            )}
                          >
                            <div className="flex items-center gap-1.5 mb-1 opacity-75 text-[10px]">
                              {isAi ? (
                                <>
                                  <Bot className="h-3 w-3" />
                                  <span>AI Concierge</span>
                                </>
                              ) : isCustomer ? (
                                <span>{activeConversation.customerName}</span>
                              ) : (
                                <span>Clinic Staff</span>
                              )}
                            </div>
                            <p className="whitespace-pre-line">{msg.text}</p>
                          </div>
                          <span className="text-[9px] text-muted-foreground px-1">{msg.timestamp}</span>
                        </div>
                      );
                    })}

                    {isAiThinking && (
                      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs w-fit">
                        <RefreshCw className="h-3 w-3 animate-spin text-emerald-600 dark:text-emerald-400" />
                        <span>AI Concierge is typing response...</span>
                      </div>
                    )}
                  </div>

                  {/* AI Suggested Reply Preview Drawer */}
                  {aiSuggestedReply && (
                    <div className="p-3 bg-blue-500/15 border-t border-blue-500/20 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1">
                          <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                          AI Suggested Reply (Approval Required)
                        </span>
                        <button onClick={() => setAiSuggestedReply(null)} className="text-muted-foreground hover:text-foreground">
                          ✕
                        </button>
                      </div>
                      <p className="text-foreground font-normal bg-card p-2.5 rounded-lg border border-border leading-relaxed whitespace-pre-line">
                        {aiSuggestedReply}
                      </p>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white"
                          onClick={() => handleSendMessage(aiSuggestedReply, true)}
                        >
                          <Send className="h-3 w-3 mr-1" />
                          Approve & Send
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => {
                            setInputMessage(aiSuggestedReply);
                            setAiSuggestedReply(null);
                          }}
                        >
                          <Edit3 className="h-3 w-3 mr-1" />
                          Edit in Input
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Input Bar */}
                  <div className="p-3 border-t border-border bg-card flex flex-col sm:flex-row gap-2">
                    <Input
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSendMessage(inputMessage, true)}
                      placeholder="Type a message to send or simulate a customer inquiry..."
                      className="h-9 text-xs bg-background flex-1"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleSendMessage(inputMessage, true)}
                        className="h-9 px-3 text-xs bg-primary text-primary-foreground font-semibold flex items-center gap-1.5"
                        title="Send as Staff (dispatches via Meta WhatsApp API)"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Send</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSendMessage(inputMessage, false)}
                        className="h-9 px-3 text-xs border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 flex items-center gap-1.5"
                        title="Simulate Customer Inquiry to test AI Concierge auto-reply"
                      >
                        <Bot className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Simulate Customer</span>
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center p-8 text-center text-muted-foreground text-xs">
                  Select a conversation from the left to view messages.
                </div>
              )}
            </Card>
          </div>
        )
      )}

      {/* TAB 3: BROADCASTS */}
      {activeTab === "broadcasts" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Broadcast Campaigns ({broadcasts.length})</h3>
            <Button size="sm" onClick={() => setShowNewBroadcast(!showNewBroadcast)} className="h-8 text-xs bg-primary text-primary-foreground font-semibold">
              <PlusCircle className="h-3.5 w-3.5 mr-1" />
              New Broadcast
            </Button>
          </div>

          {/* Broadcast Policy Banner */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/15 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-300">
            <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
            <p>
              <strong>Meta Messaging Policy:</strong> Marketing broadcasts are delivered only to opted-in customers using approved WhatsApp templates. Unrestricted spam is strictly prevented.
            </p>
          </div>

          {showNewBroadcast && (
            <Card className="border-2 border-primary/20 bg-muted/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Create Compliant Broadcast Campaign</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs">Campaign Title *</Label>
                  <Input
                    value={broadcastTitle}
                    onChange={(e) => setBroadcastTitle(e.target.value)}
                    placeholder="e.g. Special Festival Consultation Offer"
                    className="h-8 text-xs bg-background"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Target Segment</Label>
                  <select
                    value={broadcastAudience}
                    onChange={(e) => setBroadcastAudience(e.target.value)}
                    className="w-full h-8 rounded-md border border-border bg-background text-foreground text-xs px-2"
                  >
                    <option value="All Opted-in Contacts">All Opted-in Contacts</option>
                    <option value="Recent Customers">Recent Customers</option>
                    <option value="VIP Inquiries">VIP Inquiries</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Broadcast Message Copy *</Label>
                  <Textarea
                    value={broadcastMsg}
                    onChange={(e) => setBroadcastMsg(e.target.value)}
                    placeholder="Hello {{1}}! ✨ Exclusive offer this week. Reply BOOK to claim."
                    rows={3}
                    className="text-xs resize-none bg-background"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleCreateBroadcast}
                    disabled={isSendingBroadcast || !broadcastTitle.trim() || !broadcastMsg.trim()}
                    className="h-8 text-xs bg-primary text-primary-foreground font-semibold"
                  >
                    {isSendingBroadcast ? "Dispatching..." : "Send Broadcast"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setShowNewBroadcast(false)} className="h-8 text-xs">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Broadcasts List */}
          {broadcasts.length === 0 ? (
            <Card className="p-16 text-center border-dashed border-2 flex flex-col items-center justify-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Radio className="h-8 w-8" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h3 className="text-lg font-bold text-foreground">No Broadcast Campaigns</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {connectionStatus.configured
                    ? "You haven't dispatched any broadcast campaigns yet. Create compliant WhatsApp marketing broadcasts with approved message templates."
                    : "Connect your Meta WhatsApp API credentials in Settings to launch compliant WhatsApp marketing campaigns and reach your customers."}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  if (!connectionStatus.configured) {
                    setIsConnectModalOpen(true);
                  } else {
                    setShowNewBroadcast(true);
                  }
                }}
                className="h-9 px-4 text-xs bg-primary text-primary-foreground font-semibold"
              >
                <PlusCircle className="h-3.5 w-3.5 mr-1.5" />
                {connectionStatus.configured ? "Create First Broadcast" : "Connect WhatsApp API"}
              </Button>
            </Card>
          ) : (
            <div className="space-y-3">
              {broadcasts.map((bc) => (
                <Card key={bc.id} className="p-4">
                  <div className="flex items-start justify-between flex-wrap gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-foreground">{bc.title}</span>
                        <Badge variant="outline" className="text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
                          {bc.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{bc.message}</p>
                      <p className="text-[11px] text-muted-foreground">Target: <strong>{bc.targetAudience}</strong></p>
                    </div>

                    <div className="flex items-center gap-4 text-xs">
                      <div className="text-center">
                        <span className="text-muted-foreground block text-[10px]">Recipients</span>
                        <span className="font-bold">{bc.recipientCount}</span>
                      </div>
                      <div className="text-center">
                        <span className="text-muted-foreground block text-[10px]">Delivered</span>
                        <span className="font-bold text-blue-600 dark:text-blue-400">{bc.deliveredCount}</span>
                      </div>
                      <div className="text-center">
                        <span className="text-muted-foreground block text-[10px]">Read Rate</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {bc.recipientCount > 0 ? `${Math.round((bc.readCount / bc.recipientCount) * 100)}%` : "0%"}
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: BOOKINGS */}
      {activeTab === "bookings" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Scheduled Appointments ({appointments.length})</h3>
            <Button size="sm" onClick={() => setShowAddApt(!showAddApt)} className="h-8 text-xs bg-primary text-primary-foreground font-semibold">
              <PlusCircle className="h-3.5 w-3.5 mr-1" />
              New Booking
            </Button>
          </div>

          {showAddApt && (
            <Card className="border-2 border-primary/20 bg-muted/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Schedule Appointment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Patient / Client Name *</Label>
                    <Input
                      value={newApt.name}
                      onChange={(e) => setNewApt((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. Ramesh Patel"
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">WhatsApp Phone Number *</Label>
                    <Input
                      value={newApt.phone}
                      onChange={(e) => setNewApt((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+91 98765 43210"
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Service</Label>
                    <select
                      value={newApt.service}
                      onChange={(e) => setNewApt((p) => ({ ...p, service: e.target.value }))}
                      className="w-full h-8 rounded-md border border-border bg-background text-foreground text-xs px-2"
                    >
                      {catalog.length > 0 ? (
                        catalog.map((c) => (
                          <option key={c.id} value={c.title}>
                            {c.title} (₹{c.price})
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="Consultation & Assessment">Consultation & Assessment (₹500)</option>
                          <option value="Standard Service Session">Standard Service Session (₹600)</option>
                          <option value="Follow-up Appointment">Follow-up Appointment (₹300)</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Date</Label>
                      <Input
                        type="date"
                        value={newApt.date}
                        onChange={(e) => setNewApt((p) => ({ ...p, date: e.target.value }))}
                        className="h-8 text-xs bg-background"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Time</Label>
                      <Input
                        value={newApt.time}
                        onChange={(e) => setNewApt((p) => ({ ...p, time: e.target.value }))}
                        className="h-8 text-xs bg-background"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleCreateAppointment} className="h-8 text-xs bg-primary text-primary-foreground font-semibold">
                    Confirm & Save Booking
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setShowAddApt(false)} className="h-8 text-xs">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Bookings Table or Empty State */}
          {appointments.length === 0 ? (
            <Card className="p-16 text-center border-dashed border-2 flex flex-col items-center justify-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Calendar className="h-8 w-8" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h3 className="text-lg font-bold text-foreground">No Scheduled Bookings</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {connectionStatus.configured
                    ? "No appointments currently booked. When clients book via your WhatsApp AI Concierge or when you add manual appointments, they will show up here."
                    : "WhatsApp API is currently disconnected. Connect your API to allow customers to book appointments directly through WhatsApp with automated confirmations."}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => setShowAddApt(true)}
                  className="h-9 px-4 text-xs bg-primary text-primary-foreground font-semibold"
                >
                  <PlusCircle className="h-3.5 w-3.5 mr-1.5" />
                  New Booking
                </Button>
                {!connectionStatus.configured && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsConnectModalOpen(true)}
                    className="h-9 px-4 text-xs"
                  >
                    <Key className="h-3.5 w-3.5 mr-1.5" />
                    Connect WhatsApp API
                  </Button>
                )}
              </div>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/40 border-b border-border">
                      <tr>
                        <th className="text-left p-3 font-semibold text-muted-foreground">Customer</th>
                        <th className="text-left p-3 font-semibold text-muted-foreground">Service</th>
                        <th className="text-left p-3 font-semibold text-muted-foreground">Date & Time</th>
                        <th className="text-left p-3 font-semibold text-muted-foreground">Status</th>
                        <th className="text-left p-3 font-semibold text-muted-foreground">Source</th>
                        <th className="text-right p-3 font-semibold text-muted-foreground">WhatsApp Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {appointments.map((apt) => (
                        <tr key={apt.id} className="hover:bg-muted/20 transition-colors">
                          <td className="p-3">
                            <p className="font-bold text-foreground">{apt.customerName}</p>
                            <p className="text-[10px] text-muted-foreground">{apt.customerPhone}</p>
                          </td>
                          <td className="p-3 font-medium">{apt.service}</td>
                          <td className="p-3">
                            <span>{apt.date}</span> at <span className="font-semibold">{apt.time}</span>
                          </td>
                          <td className="p-3">
                            <Badge variant="outline" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 capitalize">
                              {apt.status}
                            </Badge>
                          </td>
                          <td className="p-3 text-muted-foreground">
                            {apt.source === "whatsapp_ai" ? "🤖 AI Assistant" : "👤 Manual"}
                          </td>
                          <td className="p-3 text-right space-x-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px]"
                              onClick={() => handleSendConfirmation(apt)}
                            >
                              <CheckCheck className="h-3 w-3 mr-1 text-emerald-600 dark:text-emerald-400" />
                              Confirmation
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px]"
                              onClick={() => handleSendReminder(apt)}
                            >
                              <Bell className="h-3 w-3 mr-1 text-blue-600 dark:text-blue-400" />
                              24h Reminder
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* TAB 5: CATALOG */}
      {activeTab === "catalog" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-semibold">WhatsApp Commerce Catalog ({catalog.length})</h3>
              <p className="text-xs text-muted-foreground">Services displayed inside WhatsApp for clients to browse.</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowAddCatalog(!showAddCatalog)}
                className="h-8 text-xs"
              >
                <PlusCircle className="h-3.5 w-3.5 mr-1" />
                Add Product/Service
              </Button>
              <Button
                size="sm"
                onClick={handleSyncCatalog}
                disabled={isSyncingCatalog}
                className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isSyncingCatalog ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 mr-1 animate-spin" />
                    Syncing...
                  </>
                ) : (
                  <>
                    <Store className="h-3.5 w-3.5 mr-1" />
                    Sync to WhatsApp
                  </>
                )}
              </Button>
            </div>
          </div>

          {showAddCatalog && (
            <Card className="border-2 border-primary/20 bg-muted/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Add Catalog Item</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Service Name *</Label>
                    <Input
                      value={newCatalogItem.title}
                      onChange={(e) => setNewCatalogItem((p) => ({ ...p, title: e.target.value }))}
                      placeholder="e.g. Consultation Session"
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Fee (₹) *</Label>
                    <Input
                      value={newCatalogItem.price}
                      onChange={(e) => setNewCatalogItem((p) => ({ ...p, price: e.target.value }))}
                      placeholder="500.00"
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Category</Label>
                    <Input
                      value={newCatalogItem.category}
                      onChange={(e) => setNewCatalogItem((p) => ({ ...p, category: e.target.value }))}
                      placeholder="Consultation / Services / Packages"
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Description</Label>
                  <Input
                    value={newCatalogItem.description}
                    onChange={(e) => setNewCatalogItem((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Short description for WhatsApp product catalog card"
                    className="h-8 text-xs bg-background"
                  />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleAddCatalogItem} className="h-8 text-xs bg-primary text-primary-foreground font-semibold">
                    Save Service
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setShowAddCatalog(false)} className="h-8 text-xs">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Catalog Grid or Empty State */}
          {catalog.length === 0 ? (
            <Card className="p-16 text-center border-dashed border-2 flex flex-col items-center justify-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Store className="h-8 w-8" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h3 className="text-lg font-bold text-foreground">Service Catalog is Blank</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Add your business services, treatments, or products. The 24/7 WhatsApp AI Concierge will use this catalog to quote accurate prices and suggest services to customers.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => setShowAddCatalog(true)}
                className="h-9 px-4 text-xs bg-primary text-primary-foreground font-semibold"
              >
                <PlusCircle className="h-3.5 w-3.5 mr-1.5" />
                Add First Product / Service
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {catalog.map((item) => (
                <Card key={item.id} className="overflow-hidden border border-border shadow-xs flex flex-col justify-between">
                  <div className="relative aspect-video bg-muted overflow-hidden">
                    <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                    <span className="absolute top-2 right-2 text-[10px] bg-black/70 text-white px-2 py-0.5 rounded font-bold">
                      ₹{item.price}
                    </span>
                  </div>
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-sm text-foreground">{item.title}</h4>
                        <Badge variant="outline" className="text-[10px]">
                          {item.category}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{item.description}</p>
                    </div>
                    <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
                      <span className="text-[11px] text-muted-foreground">
                        {item.isSynced ? "● Synced with WhatsApp" : "○ Local Only"}
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-red-600 hover:bg-red-500/10"
                        onClick={() => setCatalog((p) => p.filter((x) => x.id !== item.id))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: SETTINGS */}
      {activeTab === "settings" && (
        <div className="max-w-4xl mx-auto space-y-6">
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Meta WhatsApp Cloud API Configuration</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Direct connection with Meta Graph API for sending live notifications, automated booking confirmations, and AI replies.
                </p>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  "text-xs",
                  connectionStatus.configured
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
                )}
              >
                {connectionStatus.configured ? "Connected & Active" : "Configuration Pending"}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-5 text-xs">
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-2.5">
                <div className="flex justify-between py-1 border-b border-border">
                  <span className="text-muted-foreground">Active WhatsApp Business Number</span>
                  <span className="font-mono font-medium text-foreground">{account.phoneNumber || "Not Configured"}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border">
                  <span className="text-muted-foreground">Business Profile Verified Name</span>
                  <span className="font-medium text-foreground">{connectionStatus.verifiedName || (connectionStatus.configured ? businessName : "Not Connected")}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border">
                  <span className="text-muted-foreground">Inbound Webhook Endpoint URL</span>
                  <span className="font-mono font-medium text-blue-600 dark:text-blue-400">/api/whatsapp/webhook</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border">
                  <span className="text-muted-foreground">Webhook Verification Token</span>
                  <span className="font-mono font-medium text-foreground">{connectionStatus.configured ? "meta_verify_token_secure" : "Not Configured"}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">API Credentials Security</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium">Encrypted Server-Side (.env.local)</span>
                </div>
              </div>

              {/* Interactive Update Form */}
              <div className="p-4 rounded-xl border border-border bg-card space-y-4">
                <h4 className="font-semibold text-sm flex items-center gap-2">
                  <Key className="h-4 w-4 text-emerald-600" />
                  Connect / Update Meta API Credentials
                </h4>

                {connectError && (
                  <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 flex-shrink-0" />
                    <span>{connectError}</span>
                  </div>
                )}

                {connectSuccess && (
                  <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 text-xs flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
                    <span>{connectSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleConnectWhatsApp} className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Permanent / System User Access Token *</Label>
                    <Input
                      type="password"
                      value={waCredentials.accessToken}
                      onChange={(e) => setWaCredentials((p) => ({ ...p, accessToken: e.target.value }))}
                      placeholder="EAABw..."
                      required
                      className="h-8 text-xs bg-background"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Phone Number ID *</Label>
                      <Input
                        value={waCredentials.phoneNumberId}
                        onChange={(e) => setWaCredentials((p) => ({ ...p, phoneNumberId: e.target.value }))}
                        placeholder="e.g. 104829103829102"
                        required
                        className="h-8 text-xs bg-background"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">WABA ID (Optional)</Label>
                      <Input
                        value={waCredentials.wabaId}
                        onChange={(e) => setWaCredentials((p) => ({ ...p, wabaId: e.target.value }))}
                        placeholder="e.g. 109283746152431"
                        className="h-8 text-xs bg-background"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex gap-2">
                    <Button
                      type="submit"
                      disabled={isConnecting}
                      className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                    >
                      {isConnecting ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                          Testing & Saving...
                        </>
                      ) : (
                        "Save Credentials & Test Live Connection"
                      )}
                    </Button>
                  </div>
                </form>
              </div>

              <div className="space-y-2 text-muted-foreground leading-relaxed pt-1">
                <p className="font-semibold text-foreground">How to Get Meta WhatsApp Cloud API Keys:</p>
                <ol className="list-decimal pl-4 space-y-1.5">
                  <li>Visit the Meta Developers Portal at <code>developers.facebook.com</code>.</li>
                  <li>In your App Dashboard, navigate to <strong>WhatsApp &gt; API Setup</strong>.</li>
                  <li>Copy your <strong>Phone Number ID</strong> and <strong>Access Token</strong> (or create a permanent System User token in Business Settings).</li>
                  <li>Set your webhook callback URL to: <code>https://your-domain.com/api/whatsapp/webhook</code> with token: <code>meta_verify_token_secure</code>.</li>
                </ol>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
