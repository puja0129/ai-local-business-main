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
    const { accessToken, phoneNumberId, wabaId, verifyToken } = body;

    if (!accessToken || !phoneNumberId) {
      return NextResponse.json(
        { error: "Access Token and Phone Number ID are required." },
        { status: 400 }
      );
    }

    // Verify credentials against Meta Graph API
    const metaCheckUrl = `https://graph.facebook.com/v20.0/${phoneNumberId.trim()}`;
    const metaRes = await fetch(metaCheckUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
        "Content-Type": "application/json",
      },
    });

    const metaData = await metaRes.json();

    if (!metaRes.ok) {
      const errorMsg =
        metaData?.error?.message ||
        `Meta returned HTTP ${metaRes.status}. Invalid credentials.`;
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    // Update in-memory process.env
    process.env.WHATSAPP_ACCESS_TOKEN = accessToken.trim();
    process.env.WHATSAPP_PHONE_NUMBER_ID = phoneNumberId.trim();
    if (wabaId) process.env.WHATSAPP_BUSINESS_ACCOUNT_ID = wabaId.trim();
    if (verifyToken) {
      process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN = verifyToken.trim();
      process.env.WHATSAPP_VERIFY_TOKEN = verifyToken.trim();
    }

    // Persist to .env.local if running in local environment
    try {
      const envPath = path.join(process.cwd(), ".env.local");
      if (fs.existsSync(envPath)) {
        let envContent = fs.readFileSync(envPath, "utf-8");
        const updates: Record<string, string> = {
          WHATSAPP_ACCESS_TOKEN: accessToken.trim(),
          WHATSAPP_PHONE_NUMBER_ID: phoneNumberId.trim(),
          ...(wabaId ? { WHATSAPP_BUSINESS_ACCOUNT_ID: wabaId.trim() } : {}),
          ...(verifyToken ? { WHATSAPP_WEBHOOK_VERIFY_TOKEN: verifyToken.trim(), WHATSAPP_VERIFY_TOKEN: verifyToken.trim() } : {}),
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
      console.warn("[WhatsApp Connect] Could not write to .env.local:", fsErr);
    }

    return NextResponse.json({
      success: true,
      message: `Successfully connected to WhatsApp (${metaData.display_phone_number || phoneNumberId})!`,
      details: {
        id: metaData.id,
        displayPhoneNumber: metaData.display_phone_number,
        verifiedName: metaData.verified_name,
      },
    });
  } catch (error: any) {
    console.error("[WhatsApp Connect Error]:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to connect WhatsApp API" },
      { status: 500 }
    );
  }
}
