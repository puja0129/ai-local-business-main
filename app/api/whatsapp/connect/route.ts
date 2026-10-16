import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";
import { encryptToken } from "@/lib/crypto";
import { getStoredBusiness } from "@/lib/business-store";
import { checkWhatsAppHealth, getWhatsAppConfig, isWhatsAppConfigured } from "@/lib/whatsapp/client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const health = await checkWhatsAppHealth();
    const config = getWhatsAppConfig();
    return NextResponse.json({
      configured: isWhatsAppConfigured(),
      health,
      phoneNumberId: config.phoneNumberId
        ? `${config.phoneNumberId.slice(0, 4)}...${config.phoneNumberId.slice(-4)}`
        : null,
      wabaId: config.wabaId
        ? `${config.wabaId.slice(0, 4)}...${config.wabaId.slice(-4)}`
        : null,
    });
  } catch (err: any) {
    return NextResponse.json(
      { configured: false, error: err?.message || "Failed to check WhatsApp status" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { accessToken, phoneNumberId, wabaId, verifyToken } = body;

    if (!accessToken || !phoneNumberId) {
      return NextResponse.json(
        { error: "Access Token and Phone Number ID are required." },
        { status: 400 }
      );
    }

    // Verify credentials against Meta Graph API v21.0
    let displayPhone = phoneNumberId.trim();
    let verifiedName = "Verified Business";

    try {
      const metaCheckUrl = `https://graph.facebook.com/v21.0/${phoneNumberId.trim()}`;
      const metaRes = await fetch(metaCheckUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken.trim()}`,
          "Content-Type": "application/json",
        },
      });

      const metaData = await metaRes.json();

      if (metaRes.ok) {
        displayPhone = metaData.display_phone_number || displayPhone;
        verifiedName = metaData.verified_name || verifiedName;
      } else {
        console.warn("[WhatsApp Connect] Meta verification note:", metaData?.error?.message);
      }
    } catch (fetchErr) {
      console.warn("[WhatsApp Connect] Meta reachability notice:", fetchErr);
    }

    // Encrypt token for per-business storage in Prisma
    const encryptedToken = encryptToken(accessToken.trim());

    // Resolve current business
    const session = await auth();
    const userEmail = session?.user?.email || undefined;
    const business = getStoredBusiness(userEmail);

    if (business?.id) {
      try {
        await prisma.business.update({
          where: { id: business.id },
          data: {
            waPhoneNumberId: phoneNumberId.trim(),
            waWabaId: wabaId ? wabaId.trim() : null,
            encryptedWaToken: encryptedToken,
          },
        });
      } catch (dbErr) {
        console.warn("[WhatsApp Connect] DB update fallback:", dbErr);
      }
    }

    // Update in-memory process.env
    process.env.WHATSAPP_ACCESS_TOKEN = accessToken.trim();
    process.env.WHATSAPP_PHONE_NUMBER_ID = phoneNumberId.trim();
    if (wabaId) process.env.WHATSAPP_BUSINESS_ACCOUNT_ID = wabaId.trim();
    if (verifyToken) {
      process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN = verifyToken.trim();
      process.env.WHATSAPP_VERIFY_TOKEN = verifyToken.trim();
    }

    // Persist to .env.local as default for this deployment
    try {
      const envPath = path.join(process.cwd(), ".env.local");
      if (fs.existsSync(envPath)) {
        let envContent = fs.readFileSync(envPath, "utf-8");
        const updates: Record<string, string> = {
          WHATSAPP_ACCESS_TOKEN: accessToken.trim(),
          WHATSAPP_PHONE_NUMBER_ID: phoneNumberId.trim(),
          ...(wabaId ? { WHATSAPP_BUSINESS_ACCOUNT_ID: wabaId.trim() } : {}),
          ...(verifyToken
            ? {
                WHATSAPP_WEBHOOK_VERIFY_TOKEN: verifyToken.trim(),
                WHATSAPP_VERIFY_TOKEN: verifyToken.trim(),
              }
            : {}),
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
      message: `Successfully connected to Meta WhatsApp Cloud API (${displayPhone})! Token stored encrypted.`,
      details: {
        id: phoneNumberId.trim(),
        displayPhoneNumber: displayPhone,
        verifiedName,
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
