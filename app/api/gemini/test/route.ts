import { NextRequest, NextResponse } from "next/server";
import { checkGeminiHealth, isGeminiConfigured } from "@/lib/ai";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const health = await checkGeminiHealth();
    return NextResponse.json({
      success: health.status === "CONNECTED",
      status: health.status,
      message: health.message,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        status: "ERROR",
        message: error?.message || "Failed to test Gemini connection.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { apiKey } = body;

    if (apiKey && typeof apiKey === "string" && apiKey.trim().length > 0) {
      const cleanKey = apiKey.trim();
      process.env.GEMINI_API_KEY = cleanKey;

      // Persist to .env and .env.local safely
      for (const envFilename of [".env.local", ".env"]) {
        try {
          const envPath = path.join(process.cwd(), envFilename);
          if (fs.existsSync(envPath)) {
            let content = fs.readFileSync(envPath, "utf-8");
            const regex = /^GEMINI_API_KEY=.*$/m;
            if (regex.test(content)) {
              content = content.replace(regex, `GEMINI_API_KEY="${cleanKey}"`);
            } else {
              content += `\nGEMINI_API_KEY="${cleanKey}"`;
            }
            fs.writeFileSync(envPath, content, "utf-8");
          }
        } catch (e) {
          console.warn(`[Gemini Test] Could not persist to ${envFilename}:`, e);
        }
      }
    }

    const health = await checkGeminiHealth();
    return NextResponse.json({
      success: health.status === "CONNECTED",
      status: health.status,
      message: health.message,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        status: "ERROR",
        message: error?.message || "Failed to test Gemini connection.",
      },
      { status: 500 }
    );
  }
}
