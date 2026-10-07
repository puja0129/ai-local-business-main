"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  DEMO_WHATSAPP_ACCOUNT,
  DEMO_WHATSAPP_CONVERSATIONS,
  DEMO_WHATSAPP_MESSAGES,
  DEMO_WHATSAPP_APPOINTMENTS,
  DEMO_WHATSAPP_BROADCASTS,
  DEMO_WHATSAPP_CATALOG,
  DEMO_BUSINESS,
} from "@/lib/demo-data";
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
} from "lucide-react";
import { cn } from "@/lib/utils";

type WhatsAppTab = "overview" | "inbox" | "broadcasts" | "bookings" | "catalog" | "settings";

export function WhatsAppClient() {
  const [activeTab, setActiveTab] = useState<WhatsAppTab>("inbox");

  // Account State
  const [account, setAccount] = useState(DEMO_WHATSAPP_ACCOUNT);
  const [autoAiBot, setAutoAiBot] = useState(true);

  // Chat State
  const [conversations, setConversations] = useState<WhatsAppConversation[]>(DEMO_WHATSAPP_CONVERSATIONS);
  const [selectedConvId, setSelectedConvId] = useState<string>("conv-001");
  const [messagesMap, setMessagesMap] = useState<Record<string, WhatsAppMessage[]>>(DEMO_WHATSAPP_MESSAGES);
  const [inputMessage, setInputMessage] = useState("");
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [aiSuggestedReply, setAiSuggestedReply] = useState<string | null>(null);

  // Bookings State
  const [appointments, setAppointments] = useState<WhatsAppAppointment[]>(DEMO_WHATSAPP_APPOINTMENTS);
  const [showAddApt, setShowAddApt] = useState(false);
  const [newApt, setNewApt] = useState({
    name: "",
    phone: "",
    service: "Haircut & Blowdry",
    date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    time: "03:00 PM",
  });
  const [confirmNotice, setConfirmNotice] = useState<string | null>(null);

  // Broadcasts State
  const [broadcasts, setBroadcasts] = useState<WhatsAppBroadcast[]>(DEMO_WHATSAPP_BROADCASTS);
  const [showNewBroadcast, setShowNewBroadcast] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastMsg, setBroadcastMsg] = useState("");
  const [broadcastAudience, setBroadcastAudience] = useState("All Past Customers (428)");
  const [isSendingBroadcast, setIsSendingBroadcast] = useState(false);

  // Catalog State
  const [catalog, setCatalog] = useState<WhatsAppCatalogItem[]>(DEMO_WHATSAPP_CATALOG);
  const [isSyncingCatalog, setIsSyncingCatalog] = useState(false);
  const [showAddCatalog, setShowAddCatalog] = useState(false);
  const [newCatalogItem, setNewCatalogItem] = useState({
    title: "",
    price: "45.00",
    category: "Hair",
    description: "",
  });

  const activeConversation = conversations.find((c) => c.id === selectedConvId) || conversations[0];
  const activeMessages = messagesMap[selectedConvId] || [];

  const triggerNotice = (msg: string) => {
    setConfirmNotice(msg);
    setTimeout(() => setConfirmNotice(null), 5000);
  };

  // Handle Customer & Agent Send
  const handleSendMessage = async (textToSend?: string, isAgent: boolean = false) => {
    const text = textToSend || inputMessage;
    if (!text.trim()) return;

    const newMsg: WhatsAppMessage = {
      id: `msg-${Date.now()}`,
      conversationId: selectedConvId,
      sender: isAgent ? "business" : "customer",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      status: "read",
      isDemo: true,
    };

    setMessagesMap((prev) => ({
      ...prev,
      [selectedConvId]: [...(prev[selectedConvId] || []), newMsg],
    }));
    setInputMessage("");
    setAiSuggestedReply(null);

    // If customer sent message and AI bot is enabled
    if (!isAgent && autoAiBot) {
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
            isDemo: true,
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

  // Generate AI reply suggestion for approval
  const handleGenerateAiReplySuggestion = async () => {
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
    if (!newApt.name.trim()) return;
    try {
      const res = await fetch("/api/whatsapp/book-appointment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: newApt.name,
          customerPhone: newApt.phone || "+44 7700 900" + Math.floor(100 + Math.random() * 900),
          service: newApt.service,
          date: newApt.date,
          time: newApt.time,
        }),
      });
      const data = await res.json();
      if (data.appointment) {
        setAppointments((prev) => [data.appointment, ...prev]);
        triggerNotice(data.message || "Booking created & WhatsApp confirmation sent.");
      }
    } catch (err) {
      console.error(err);
    }
    setShowAddApt(false);
    setNewApt({
      name: "",
      phone: "",
      service: "Haircut & Blowdry",
      date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
      time: "03:00 PM",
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
      triggerNotice(data.message || `Confirmation template sent to ${apt.customerName}.`);
    } catch (err) {
      console.error(err);
    }
  };

  // Trigger 24h Reminder Simulation
  const handleSendReminder = (apt: WhatsAppAppointment) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === apt.id ? { ...a, reminderSent: true } : a))
    );
    triggerNotice(`Demo Mode — 24-Hour WhatsApp Reminder template simulated to ${apt.customerName} (${apt.customerPhone}).`);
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
      description: newCatalogItem.description || "Premium salon treatment at ABC Salon.",
      price: newCatalogItem.price,
      currency: "GBP",
      category: newCatalogItem.category,
      imageUrl: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400",
      isSynced: false,
      syncedAt: null,
    };
    setCatalog((prev) => [item, ...prev]);
    setShowAddCatalog(false);
    setNewCatalogItem({ title: "", price: "45.00", category: "Hair", description: "" });
    triggerNotice(`${item.title} added to catalog.`);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fade-in text-foreground">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">WhatsApp Business Suite</h1>
            <Badge variant="outline" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 text-xs">
              Meta Cloud API Ready
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Omnichannel AI Concierge, automated bookings, broadcast campaigns, and service catalog.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="demo">Demo Mode</Badge>
        </div>
      </div>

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
          { id: "inbox", label: "Inbox", icon: <MessageSquare className="h-4 w-4" />, count: 1 },
          { id: "broadcasts", label: "Broadcasts", icon: <Radio className="h-4 w-4" /> },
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
                  <p className="text-base font-bold mt-0.5">+44 7700 900***</p>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">● Simulated Live</span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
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
                  <p className="text-xl font-bold mt-0.5">428 Clients</p>
                  <span className="text-[10px] text-purple-600 dark:text-purple-400 font-medium">98% Delivery Rate</span>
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
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">Meta Commerce Synced</span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Store className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Auto AI Bot Switch Card */}
          <Card className="border-emerald-500/30 bg-emerald-500/10">
            <CardContent className="p-5 flex items-center justify-between flex-wrap gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Bot className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <span className="font-bold text-sm">24/7 AI Receptionist & Booking Bot</span>
                  <Badge variant="outline" className="bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-[10px]">
                    Active
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Automatically handles customer inquiries, provides accurate service pricing, and books appointments.
                </p>
              </div>

              <div className="flex items-center gap-2">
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
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: INBOX */}
      {activeTab === "inbox" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[620px]">
          {/* Left Panel: Conversation List */}
          <Card className="lg:col-span-4 flex flex-col overflow-hidden h-full">
            <CardHeader className="p-3 border-b border-border bg-muted/20">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-bold uppercase tracking-wider">Conversations</CardTitle>
                <Badge variant="outline" className="text-[10px]">
                  3 Active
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
                      {c.customerName[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold truncate text-foreground">{c.customerName}</span>
                        <span className="text-[10px] text-muted-foreground">{c.lastMessageTime}</span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{c.lastMessage}</p>
                      <div className="flex gap-1 mt-1.5 flex-wrap">
                        {c.tags.map((t) => (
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
            {/* Chat Header */}
            <div className="p-3.5 border-b border-border bg-muted/20 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                  {activeConversation.customerName[0]}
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
                          <span>Salon Agent</span>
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
                  <span>AI Concierge is thinking...</span>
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
            <div className="p-3 border-t border-border bg-card flex gap-2">
              <Input
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage(inputMessage, true)}
                placeholder="Type a message or simulate customer query..."
                className="h-9 text-xs bg-background"
              />
              <Button size="sm" onClick={() => handleSendMessage(inputMessage, true)} className="h-9 px-4 text-xs bg-primary text-primary-foreground font-semibold">
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>
        </div>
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
                    placeholder="e.g. Weekend Hair Spa Flash Sale"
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
                    <option value="All Past Customers (428)">All Past Customers (428 contacts)</option>
                    <option value="Hair Service Clients (185)">Hair Service Clients (185 contacts)</option>
                    <option value="VIP & Bridal Clients (64)">VIP & Bridal Clients (64 contacts)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Broadcast Message Copy *</Label>
                  <Textarea
                    value={broadcastMsg}
                    onChange={(e) => setBroadcastMsg(e.target.value)}
                    placeholder="Hey {{1}}! ✨ Enjoy 20% off all treatments this weekend. Reply BOOK to claim."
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
                        {Math.round((bc.readCount / bc.recipientCount) * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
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
                    <Label className="text-xs">Customer Name *</Label>
                    <Input
                      value={newApt.name}
                      onChange={(e) => setNewApt((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. Jessica Davies"
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Phone Number</Label>
                    <Input
                      value={newApt.phone}
                      onChange={(e) => setNewApt((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+44 7700 900123"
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
                      <option value="Haircut & Blowdry">Haircut & Blowdry (£45)</option>
                      <option value="Balayage & Hair Colouring">Balayage & Colouring (£120)</option>
                      <option value="Bridal Luxury Makeover">Bridal Luxury Makeover (£250)</option>
                      <option value="Deep Nourishing Hair Spa">Deep Nourishing Hair Spa (£55)</option>
                      <option value="Keratin Smoothing Treatment">Keratin Treatment (£150)</option>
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
                    Confirm & Dispatch Template
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setShowAddApt(false)} className="h-8 text-xs">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Bookings Table */}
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
                      placeholder="e.g. Balayage Highlights"
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Price (£) *</Label>
                    <Input
                      value={newCatalogItem.price}
                      onChange={(e) => setNewCatalogItem((p) => ({ ...p, price: e.target.value }))}
                      placeholder="45.00"
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Category</Label>
                    <Input
                      value={newCatalogItem.category}
                      onChange={(e) => setNewCatalogItem((p) => ({ ...p, category: e.target.value }))}
                      placeholder="Hair / Colour / Spa"
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Description</Label>
                  <Input
                    value={newCatalogItem.description}
                    onChange={(e) => setNewCatalogItem((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Short description for WhatsApp product card"
                    className="h-8 text-xs bg-background"
                  />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleAddCatalogItem} className="h-8 text-xs bg-primary text-primary-foreground font-semibold">
                    Save Item
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setShowAddCatalog(false)} className="h-8 text-xs">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Catalog Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {catalog.map((item) => (
              <Card key={item.id} className="overflow-hidden border border-border shadow-xs flex flex-col justify-between">
                <div className="relative aspect-video bg-muted overflow-hidden">
                  <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                  <span className="absolute top-2 right-2 text-[10px] bg-black/70 text-white px-2 py-0.5 rounded font-bold">
                    £{item.price}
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
        </div>
      )}

      {/* TAB 6: SETTINGS */}
      {activeTab === "settings" && (
        <Card className="max-w-3xl mx-auto">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">WhatsApp Cloud API Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-muted/40 border border-border space-y-2">
              <div className="flex justify-between py-1 border-b border-border">
                <span className="text-muted-foreground">Connection Status</span>
                <Badge variant="outline" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
                  Simulated Active (Demo Mode)
                </Badge>
              </div>
              <div className="flex justify-between py-1 border-b border-border">
                <span className="text-muted-foreground">Masked Phone Number</span>
                <span className="font-mono font-medium">+44 7700 900***</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border">
                <span className="text-muted-foreground">WhatsApp Business Account ID (WABA)</span>
                <span className="font-mono font-medium">waba_94829103829***</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border">
                <span className="text-muted-foreground">Webhook Endpoint URL</span>
                <span className="font-mono font-medium text-blue-600 dark:text-blue-400">/api/whatsapp/webhook</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Security & Access Tokens</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">Encrypted Server-Side Only (Never Exposed)</span>
              </div>
            </div>

            <div className="space-y-1 text-muted-foreground leading-relaxed pt-2">
              <p className="font-semibold text-foreground">Production Connection Steps:</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>Create a Meta Developer App at <code>developers.facebook.com</code>.</li>
                <li>Add the WhatsApp product and select your Meta Business Manager account.</li>
                <li>Configure <code>WHATSAPP_ACCESS_TOKEN</code> and <code>WHATSAPP_PHONE_NUMBER_ID</code> in <code>.env.local</code>.</li>
                <li>Set Webhook URL to <code>https://your-domain.com/api/whatsapp/webhook</code> with your verify token.</li>
              </ol>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
