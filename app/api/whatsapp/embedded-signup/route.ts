import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getStoredBusiness } from "@/lib/business-store";
import { prisma } from "@/lib/prisma";
import { encryptToken } from "@/lib/crypto";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, wabaId, phoneNumberId } = body;

    // Feature flag check
    const isEnabled = process.env.NEXT_PUBLIC_EMBEDDED_SIGNUP === "true";
    if (!isEnabled) {
      return NextResponse.json(
        {
          error:
            "Meta Embedded Signup is currently pending Meta App Review. Use manual Token & Phone ID configuration in Settings.",
        },
        { status: 403 }
      );
    }

    if (!code || !wabaId || !phoneNumberId) {
      return NextResponse.json(
        { error: "code, wabaId, and phoneNumberId are required." },
        { status: 400 }
      );
    }

    const appId = process.env.META_APP_ID;
    const appSecret = process.env.WHATSAPP_APP_SECRET;

    if (!appId || !appSecret) {
      return NextResponse.json(
        { error: "META_APP_ID and WHATSAPP_APP_SECRET must be configured." },
        { status: 500 }
      );
    }

    // 1. Exchange the code for an access token
    const tokenUrl = `https://graph.facebook.com/v21.0/oauth/access_token?client_id=${appId}&client_secret=${appSecret}&code=${code}`;
    const tokenRes = await fetch(tokenUrl, { method: "GET" });
    const tokenData = await tokenRes.json();

    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.json(
        { error: tokenData?.error?.message || "Failed to exchange Embedded Signup code." },
        { status: 400 }
      );
    }

    const userAccessToken = tokenData.access_token;

    // 2. Subscribe the app to the WABA webhooks
    const subscribeUrl = `https://graph.facebook.com/v21.0/${wabaId}/subscribed_apps`;
    await fetch(subscribeUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${userAccessToken}`,
        "Content-Type": "application/json",
      },
    });

    // 3. Encrypt and store per business
    const encryptedToken = encryptToken(userAccessToken);
    const session = await auth();
    const business = getStoredBusiness(session?.user?.email || undefined);

    if (business?.id) {
      await prisma.business.update({
        where: { id: business.id },
        data: {
          waPhoneNumberId: phoneNumberId,
          waWabaId: wabaId,
          encryptedWaToken: encryptedToken,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "WhatsApp Business Account connected and subscribed via Meta Embedded Signup!",
      wabaId,
      phoneNumberId,
    });
  } catch (err: any) {
    console.error("[Embedded Signup Error]:", err);
    return NextResponse.json({ error: err?.message }, { status: 500 });
  }
}
