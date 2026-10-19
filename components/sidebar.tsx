"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Star,
  FileText,
  Image as ImageIcon,
  BarChart3,
  Users,
  MapPin,
  Globe,
  Settings,
  MessageSquare,
  Sparkles,
  Building2,
  ChevronRight,
  X,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { BusinessSwitcherModal } from "./business-switcher-modal";
import type { Business } from "@/types";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | number;
  comingSoon?: boolean;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: "",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: <LayoutDashboard className="h-4 w-4" />,
      },
    ],
  },
  {
    title: "Google Business",
    items: [
      {
        label: "Overview",
        href: "/dashboard",
        icon: <Building2 className="h-4 w-4" />,
      },
      {
        label: "AI Review Reply",
        href: "/reviews",
        icon: <Star className="h-4 w-4 text-amber-500" />,
      },
      {
        label: "Google Posts",
        href: "/posts",
        icon: <FileText className="h-4 w-4 text-blue-500" />,
      },
      {
        label: "Media & AI Studio",
        href: "/media",
        icon: <ImageIcon className="h-4 w-4 text-purple-500" />,
      },
      {
        label: "Profile Score",
        href: "/profile-score",
        icon: <BarChart3 className="h-4 w-4 text-emerald-500" />,
      },
      {
        label: "Local Rankings",
        href: "/rankings",
        icon: <MapPin className="h-4 w-4 text-rose-500" />,
      },
      {
        label: "Competitor Analysis",
        href: "/competitors",
        icon: <Users className="h-4 w-4 text-indigo-500" />,
      },
      {
        label: "Automations",
        href: "/automations",
        icon: <Zap className="h-4 w-4 text-amber-500" />,
      },
      {
        label: "Local Website",
        href: "/website",
        icon: <Globe className="h-4 w-4 text-teal-500" />,
      },
    ],
  },
  {
    title: "Customer Channels",
    items: [
      {
        label: "WhatsApp CRM",
        href: "/whatsapp",
        icon: <MessageSquare className="h-4 w-4 text-emerald-500" />,
      },
    ],
  },
  {
    title: "System",
    items: [
      {
        label: "Settings & APIs",
        href: "/settings",
        icon: <Settings className="h-4 w-4" />,
      },
    ],
  },
];

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [business, setBusiness] = useState<Business | null>(null);
  const [locations, setLocations] = useState<Business[]>([]);
  const [userEmail, setUserEmail] = useState<string>("");
  const [syncStatus, setSyncStatus] = useState<string>("");
  const [syncMessage, setSyncMessage] = useState<string>("");
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);

  const fetchBusinessData = async () => {
    try {
      const res = await fetch("/api/business");
      const data = await res.json();
      if (data.business) {
        setBusiness(data.business);
        if (!data.locations || data.locations.length === 0) {
          setLocations([data.business]);
        }
      }
      if (data.locations && data.locations.length > 0) {
        setLocations(data.locations);
      }
      if (data.connectedAccount?.email) setUserEmail(data.connectedAccount.email);
      if (data.syncStatus) setSyncStatus(data.syncStatus);
      if (data.syncMessage) setSyncMessage(data.syncMessage);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchBusinessData();
  }, []);

  const handleSelectLocation = async (locationId: string) => {
    try {
      const res = await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "select_location", locationId }),
      });
      const data = await res.json();
      if (data.business) {
        setBusiness(data.business);
        // Refresh page so all client components load the new location data
        router.refresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRefresh = async () => {
    try {
      await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_gbp" }),
      });
      await fetchBusinessData();
      router.refresh();
    } catch (err) {
      console.error(err);
    }
  };

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 h-full w-60 bg-card border-r border-border z-50 flex flex-col transition-colors duration-200",
          "lg:translate-x-0 lg:relative lg:z-auto",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-border">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm tracking-tight">
              AI Local Business
            </span>
          </Link>
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden p-1 rounded-md hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Business selector button */}
        <div className="px-3 pt-3 pb-2">
          <button
            onClick={() => setIsSwitcherOpen(true)}
            title="Click to switch Google Business Profile"
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-muted/40 hover:bg-muted/70 transition-all text-left border border-border/60 hover:border-primary/40 group"
          >
            <div className="w-7 h-7 rounded-full bg-primary/10 group-hover:bg-primary/20 text-primary flex items-center justify-center flex-shrink-0 font-bold text-xs transition-colors">
              {business?.name?.[0] || locations[0]?.name?.[0] || "V"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold truncate text-foreground">
                  {business?.name || locations[0]?.name || "Vortex Aziel"}
                </p>
                {locations.length > 1 && (
                  <span className="text-[9px] bg-primary/15 text-primary font-bold px-1 rounded">
                    {locations.length}
                  </span>
                )}
              </div>
              <p className="text-[10px] text-muted-foreground truncate">
                {business?.category || locations[0]?.category || "Software company"}
              </p>
            </div>
            <ChevronRight className="h-3 w-3 text-muted-foreground group-hover:text-foreground transition-colors flex-shrink-0" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 pb-4 space-y-4">
          {navSections.map((section) => (
            <div key={section.title || "main"} className="space-y-0.5">
              {section.title && (
                <p className="text-[11px] font-bold text-muted-foreground/80 uppercase tracking-wider px-2.5 mb-1.5 mt-2">
                  {section.title}
                </p>
              )}
              <ul className="space-y-0.5">
                {section.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onClose}
                      className={cn(
                        "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors",
                        isActive(item.href)
                          ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                      )}
                    >
                      {item.icon}
                      <span className="flex-1">{item.label}</span>
                      {item.badge !== undefined && (
                        <Badge
                          variant="secondary"
                          className="text-[10px] h-4 px-1.5 ml-auto"
                        >
                          {item.badge}
                        </Badge>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      {/* Switcher Modal */}
      <BusinessSwitcherModal
        isOpen={isSwitcherOpen}
        onClose={() => setIsSwitcherOpen(false)}
        locations={locations}
        activeLocationId={business?.id}
        userEmail={userEmail}
        syncStatus={syncStatus}
        syncMessage={syncMessage}
        onSelectLocation={handleSelectLocation}
        onRefresh={handleRefresh}
      />
    </>
  );
}
