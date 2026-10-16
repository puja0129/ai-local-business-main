/**
 * Cloudinary Media Management & Upload Service
 */

import { v2 as cloudinary } from "cloudinary";

function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "";
  const apiKey = process.env.CLOUDINARY_API_KEY || "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET || "";

  if (cloudName && apiKey && apiSecret) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    return true;
  }
  return false;
}

export function isCloudinaryConfigured(): boolean {
  return configureCloudinary();
}

export async function checkCloudinaryHealth(): Promise<{
  status: "CONNECTED" | "NEEDS_CONFIGURATION" | "ERROR";
  message: string;
}> {
  if (!isCloudinaryConfigured()) {
    return {
      status: "NEEDS_CONFIGURATION",
      message: "Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET.",
    };
  }

  try {
    const res = await cloudinary.api.ping();
    if (res.status === "ok") {
      return {
        status: "CONNECTED",
        message: "Connected & Active: Cloudinary Media Storage authenticated.",
      };
    }
    return {
      status: "ERROR",
      message: "Cloudinary responded but ping was not OK.",
    };
  } catch (error: any) {
    return {
      status: "ERROR",
      message: error?.message || "Cloudinary connection error",
    };
  }
}

export async function uploadToCloudinary(
  fileBase64OrUrl: string,
  options: {
    folder?: string;
    resourceType?: "image" | "video" | "auto";
  } = {}
): Promise<{
  url: string;
  publicId: string;
  format: string;
  resourceType: string;
}> {
  if (!isCloudinaryConfigured()) {
    // If Cloudinary credentials are not present, return the original URL or generate placeholder
    return {
      url: fileBase64OrUrl.startsWith("http")
        ? fileBase64OrUrl
        : "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1000&auto=format&fit=crop&q=80",
      publicId: `media-${Date.now()}`,
      format: "jpg",
      resourceType: options.resourceType || "image",
    };
  }

  const result = await cloudinary.uploader.upload(fileBase64OrUrl, {
    folder: options.folder || "local-business-media",
    resource_type: options.resourceType || "auto",
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
    format: result.format,
    resourceType: result.resource_type,
  };
}
