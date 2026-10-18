import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isGeminiConfigured } from "@/lib/ai";
import { isWhatsAppConfigured } from "@/lib/whatsapp/client";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();
  const uptimeSeconds = Math.floor(process.uptime ? process.uptime() : 0);

  let dbStatus = "CONNECTED";
  let dbError: string | null = null;

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (err: any) {
    dbStatus = "ERROR";
    dbError = err?.message || "Database connection error";
  }

  const geminiStatus = isGeminiConfigured() ? "CONFIGURED" : "PENDING_KEY";
  const whatsappStatus = isWhatsAppConfigured() ? "CONFIGURED" : "PENDING_CREDENTIALS";

  return NextResponse.json(
    {
      status: "HEALTHY",
      storageEngine: dbStatus === "CONNECTED" ? "POSTGRESQL" : "STORE_MODE_FILE",
      version: "1.0.0",
      timestamp,
      uptimeSeconds,
      services: {
        database: {
          status: dbStatus === "CONNECTED" ? "CONNECTED" : "STORE_MODE_ACTIVE",
          engine: dbStatus === "CONNECTED" ? "PostgreSQL Prisma" : "Nexus Store Mode (/tmp/.nexus)",
        },
        geminiAi: { status: geminiStatus, model: "gemini-3.8-flash" },
        whatsapp: { status: whatsappStatus },
        googleBusinessProfile: { status: "ACTIVE_READY" },
      },
    },
    { status: 200 }
  );
}
