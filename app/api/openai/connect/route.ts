import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
    }

    const body = await request.json();
    const { apiKey } = body;

    if (!apiKey || typeof apiKey !== "string" || !apiKey.trim().startsWith("sk-")) {
      return NextResponse.json(
        { error: "Invalid API key format. OpenAI API keys typically start with 'sk-'." },
        { status: 400 }
      );
    }

    const cleanKey = apiKey.trim();

    // Verify key with OpenAI API live
    const testRes = await fetch("https://api.openai.com/v1/models", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${cleanKey}`,
      },
    });

    const testData = await testRes.json();

    if (!testRes.ok) {
      const errorMsg =
        testData?.error?.message ||
        `OpenAI returned HTTP ${testRes.status}. Verification failed.`;
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    // Update in-memory process.env
    process.env.OPENAI_API_KEY = cleanKey;

    // Persist to .env.local if file exists
    try {
      const envPath = path.join(process.cwd(), ".env.local");
      if (fs.existsSync(envPath)) {
        let envContent = fs.readFileSync(envPath, "utf-8");
        const regex = /^OPENAI_API_KEY=.*$/m;
        if (regex.test(envContent)) {
          envContent = envContent.replace(regex, `OPENAI_API_KEY=${cleanKey}`);
        } else {
          envContent += `\nOPENAI_API_KEY=${cleanKey}`;
        }
        fs.writeFileSync(envPath, envContent, "utf-8");
      }
    } catch (fsErr) {
      console.warn("[OpenAI Connect] Could not write to .env.local:", fsErr);
    }

    return NextResponse.json({
      success: true,
      message: "Successfully connected to OpenAI API! (GPT-4o & DALL-E ready)",
    });
  } catch (error: any) {
    console.error("[OpenAI Connect Error]:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to verify OpenAI API key" },
      { status: 500 }
    );
  }
}
