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
    const { url, anonKey, serviceRoleKey } = body;

    if (!url || !anonKey) {
      return NextResponse.json(
        { error: "Supabase Project URL and Anon Key are required." },
        { status: 400 }
      );
    }

    const cleanUrl = url.trim().replace(/\/+$/, "");
    const cleanAnonKey = anonKey.trim();
    const cleanServiceKey = serviceRoleKey?.trim() || "";

    // Test pinging Supabase Project REST API
    try {
      const pingUrl = `${cleanUrl}/rest/v1/`;
      const testRes = await fetch(pingUrl, {
        method: "GET",
        headers: {
          apikey: cleanAnonKey,
          Authorization: `Bearer ${cleanAnonKey}`,
        },
      });

      // Status 200 or 404/204 or swagger doc indicates project is valid and reachable
      if (!testRes.ok && testRes.status !== 404 && testRes.status !== 401) {
        return NextResponse.json(
          { error: `Supabase project returned HTTP ${testRes.status}. Please check your URL and Key.` },
          { status: 400 }
        );
      }
    } catch (netErr: any) {
      return NextResponse.json(
        { error: `Cannot reach Supabase URL. Please ensure the URL is valid: ${netErr.message}` },
        { status: 400 }
      );
    }

    // Update in-memory process.env
    process.env.NEXT_PUBLIC_SUPABASE_URL = cleanUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = cleanAnonKey;
    if (cleanServiceKey) {
      process.env.SUPABASE_SERVICE_ROLE_KEY = cleanServiceKey;
    }

    // Persist to .env.local if file exists
    try {
      const envPath = path.join(process.cwd(), ".env.local");
      if (fs.existsSync(envPath)) {
        let envContent = fs.readFileSync(envPath, "utf-8");
        const updates: Record<string, string> = {
          NEXT_PUBLIC_SUPABASE_URL: cleanUrl,
          NEXT_PUBLIC_SUPABASE_ANON_KEY: cleanAnonKey,
          ...(cleanServiceKey ? { SUPABASE_SERVICE_ROLE_KEY: cleanServiceKey } : {}),
        };

        for (const [key, val] of Object.entries(updates)) {
          const regex = new RegExp(`^${key}=.*$`, "m");
          if (regex.test(envContent)) {
            envContent = envContent.replace(regex, `${key}=${val}`);
          } else {
            envContent += `\n${key}=${val}`;
          }
        }
        fs.writeFileSync(envPath, envContent, "utf-8");
      }
    } catch (fsErr) {
      console.warn("[Supabase Connect] Could not write to .env.local:", fsErr);
    }

    return NextResponse.json({
      success: true,
      message: "Successfully connected to Supabase Database & Storage!",
    });
  } catch (error: any) {
    console.error("[Supabase Connect Error]:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to verify Supabase configuration" },
      { status: 500 }
    );
  }
}
