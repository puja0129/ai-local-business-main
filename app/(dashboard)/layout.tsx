"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "@/components/sidebar";
import { Menu, Bell, LogOut, Building2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut, signIn } from "next-auth/react";
import Image from "next/image";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<{
    name?: string | null;
    email?: string | null;
    image?: string | null;
  } | null>(null);
  const [businessName, setBusinessName] = useState<string | null>(null);

  const fetchAuth = () => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.user && data.user.email) {
          setUser(data.user);
          if (data.business?.name) {
            setBusinessName(data.business.name);
          }
        } else {
          setUser(null);
          setBusinessName(null);
        }
      })
      .catch(() => {
        setUser(null);
      });
  };

  useEffect(() => {
    fetchAuth();
  }, []);

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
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

            {user?.email ? (
              <>
                <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-muted/50 border border-border/60">
                  {user.image ? (
                    <Image
                      src={user.image}
                      alt={user.name || "User"}
                      width={24}
                      height={24}
                      className="rounded-full border border-border"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold shadow-xs">
                      {user.name?.[0] || user.email[0]?.toUpperCase() || "U"}
                    </div>
                  )}
                  <div className="hidden sm:flex flex-col text-left leading-tight pr-1">
                    <span className="text-xs font-semibold text-foreground max-w-[140px] truncate">
                      {user.name || user.email.split("@")[0]}
                    </span>
                    <span className="text-[10px] text-muted-foreground max-w-[140px] truncate">
                      {businessName ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium truncate flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                          {businessName}
                        </span>
                      ) : (
                        user.email
                      )}
                    </span>
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                  onClick={async () => {
                    try {
                      await fetch("/api/business", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "disconnect" }),
                      });
                    } catch {}
                    signOut({ callbackUrl: "/login" });
                  }}
                  title="Sign out & disconnect"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
                className="text-xs h-8 gap-1.5 bg-blue-600 hover:bg-blue-700 text-white"
              >
                Sign In with Google
              </Button>
            )}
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
