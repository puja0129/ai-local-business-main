"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "@/components/sidebar";
import { DemoBanner } from "@/components/demo-banner";
import { Menu, Bell, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "next-auth/react";
import Image from "next/image";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<{ name?: string | null; email?: string | null; image?: string | null } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Demo banner */}
        <DemoBanner />

        {/* Top bar */}
        <header className="h-14 border-b border-border bg-card/95 backdrop-blur-sm flex items-center justify-between px-4 flex-shrink-0 transition-colors">
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-muted"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex-1" />

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg">
              <Bell className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-muted/50 border border-border/60">
              {user?.image ? (
                <Image
                  src={user.image}
                  alt={user.name || "User"}
                  width={26}
                  height={26}
                  className="rounded-full border border-border"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-bold">
                  {user?.name?.[0] || user?.email?.[0] || "U"}
                </div>
              )}
              <div className="hidden sm:flex flex-col text-left leading-tight pr-1">
                <span className="text-xs font-semibold text-foreground max-w-[140px] truncate">
                  {user?.name || "Demo User"}
                </span>
                <span className="text-[10px] text-muted-foreground max-w-[140px] truncate">
                  {user?.email || "demo@abcsalon.com"}
                </span>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg"
              onClick={() => signOut({ callbackUrl: "/login" })}
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto scrollbar-thin bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
