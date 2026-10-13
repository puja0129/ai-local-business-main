"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
        label: "Reviews",
        href: "/reviews",
        icon: <Star className="h-4 w-4 text-amber-500" />,
        badge: 17,
      },
      {
        label: "Posts",
        href: "/posts",
        icon: <FileText className="h-4 w-4 text-blue-500" />,
      },
      {
        label: "Media",
        href: "/media",
        icon: <ImageIcon className="h-4 w-4 text-emerald-500" />,
      },
      {
        label: "Profile Score",
        href: "/profile-score",
        icon: <BarChart3 className="h-4 w-4 text-purple-500" />,
        badge: "82",
      },
      {
        label: "Competitors",
        href: "/competitors",
        icon: <Users className="h-4 w-4 text-rose-500" />,
      },
      {
        label: "Rankings",
        href: "/rankings",
        icon: <MapPin className="h-4 w-4 text-indigo-500" />,
      },
    ],
  },
  {
    title: "AI Tools",
    items: [
      {
        label: "Auto-Pilot Hub",
        href: "/automations",
        icon: <Zap className="h-4 w-4 text-amber-500" />,
        badge: "⚡",
      },
      {
        label: "Website Generator",
        href: "/website-generator",
        icon: <Globe className="h-4 w-4 text-cyan-600" />,
      },
    ],
  },
  {
    title: "WhatsApp Suite",
    items: [
      {
        label: "WhatsApp Business",
        href: "/whatsapp",
        icon: <MessageSquare className="h-4 w-4 text-emerald-600" />,
        badge: "AI",
      },
    ],
  },
];

import { useState, useEffect } from "react";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const [business, setBusiness] = useState<{ name: string; location: string; rating: number } | null>(null);

  useEffect(() => {
    fetch("/api/business")
      .then((res) => res.json())
      .then((data) => {
        if (data.business) {
          setBusiness(data.business);
        }
      })
      .catch(() => {});
  }, []);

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

        {/* Business selector */}
        <div className="px-3 pt-3 pb-2">
          <button className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-muted/40 hover:bg-muted/70 transition-colors text-left border border-border/60">
            <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-bold text-primary">
                {business?.name?.[0] || "R"}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate text-foreground">
                {business?.name || "Radha Krishna Marketing LTD"}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">
                {business?.location || "Rajkot, Gujarat"} • {business?.rating ? `${business.rating} ★` : "4.9 ★"}
              </p>
            </div>
            <ChevronRight className="h-3 w-3 text-muted-foreground flex-shrink-0" />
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
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        item.comingSoon && "opacity-60 cursor-default"
                      )}
                    >
                      {item.icon}
                      <span className="flex-1">{item.label}</span>
                      {item.badge !== undefined && (
                        <span
                          className={cn(
                            "text-[10px] px-1.5 py-0.2 rounded-full font-bold",
                            isActive(item.href)
                              ? "bg-primary-foreground/20 text-primary-foreground"
                              : item.badge === "AI"
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : "bg-red-500/15 text-red-600 dark:text-red-400"
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                      {item.comingSoon && (
                        <Badge variant="secondary" className="text-[9px] py-0 px-1.5">
                          Soon
                        </Badge>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Settings */}
        <div className="px-3 pb-4 border-t border-border pt-3">
          <Link
            href="/settings"
            className={cn(
              "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors",
              pathname === "/settings"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Settings className="h-4 w-4" />
            <span>Settings & Integrations</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
