import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { checkCloudinaryHealth } from "@/lib/cloudinary";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { cloudName, apiKey, apiSecret } = body;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "Cloud Name, API Key, and API Secret are required." },
        { status: 400 }
      );
    }

    // Configure cloudinary instance to verify
    cloudinary.config({
      cloud_name: cloudName.trim(),
      api_key: apiKey.trim(),
      api_secret: apiSecret.trim(),
      secure: true,
    });

    const pingRes = await cloudinary.api.ping();
    if (pingRes.status !== "ok") {
      return NextResponse.json(
        { error: "Cloudinary credentials verification failed (ping unsuccessful)." },
        { status: 400 }
      );
    }

    // Set process env
    process.env.CLOUDINARY_CLOUD_NAME = cloudName.trim();
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = cloudName.trim();
    process.env.CLOUDINARY_API_KEY = apiKey.trim();
    process.env.CLOUDINARY_API_SECRET = apiSecret.trim();

    // Persist to .env and .env.local
    for (const envFilename of [".env.local", ".env"]) {
      try {
        const envPath = path.join(process.cwd(), envFilename);
        if (fs.existsSync(envPath)) {
          let content = fs.readFileSync(envPath, "utf-8");
          const pairs: [string, string][] = [
            ["CLOUDINARY_CLOUD_NAME", cloudName.trim()],
            ["NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", cloudName.trim()],
            ["CLOUDINARY_API_KEY", apiKey.trim()],
            ["CLOUDINARY_API_SECRET", apiSecret.trim()],
          ];

          for (const [key, val] of pairs) {
            const regex = new RegExp(`^${key}=.*$`, "m");
            if (regex.test(content)) {
              content = content.replace(regex, `${key}="${val}"`);
            } else {
              content += `\n${key}="${val}"`;
            }
          }
          fs.writeFileSync(envPath, content, "utf-8");
        }
      } catch (e) {
        console.warn(`[Cloudinary Connect] Could not persist to ${envFilename}:`, e);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Connected & Active: Cloudinary Media Storage verified and configured.",
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        error: error?.message || "Failed to connect to Cloudinary.",
      },
      { status: 500 }
    );
  }
}
