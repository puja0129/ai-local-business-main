import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: {
    default: "AI Local Business — Manage your Google Business Profile with AI",
    template: "%s | AI Local Business",
  },
  description:
    "AI-powered Google Business Profile management. Manage reviews, posts, media, and local rankings with the power of AI.",
  keywords: ["Google Business Profile", "local SEO", "review management", "AI"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="font-sans antialiased bg-background text-foreground">
        <ThemeProvider defaultTheme="light" storageKey="ai-local-business-theme">
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
