/**
 * Storage Service
 * Handles media uploads, format validation, and storage in Supabase Storage or demo storage.
 */

import { supabase } from "@/lib/supabase";
import type { MediaItem, MediaType } from "@/types";

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  mediaType?: MediaType;
}

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
export const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];

export const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB

export function validateMediaFile(file: { type: string; size: number }): FileValidationResult {
  const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
  const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type);

  if (!isImage && !isVideo) {
    return {
      valid: false,
      error: "Unsupported file format. Please upload JPG, PNG, WEBP, MP4, MOV, or WEBM.",
    };
  }

  if (isImage && file.size > MAX_IMAGE_SIZE) {
    return {
      valid: false,
      error: "Image exceeds maximum allowed size of 10MB.",
    };
  }

  if (isVideo && file.size > MAX_VIDEO_SIZE) {
    return {
      valid: false,
      error: "Video exceeds maximum allowed size of 50MB.",
    };
  }

  return {
    valid: true,
    mediaType: isVideo ? "VIDEO" : "PHOTO",
  };
}

export async function uploadMediaItem(
  businessId: string,
  file: File,
  previewUrl?: string
): Promise<MediaItem> {
  const validation = validateMediaFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const mediaType = validation.mediaType || "PHOTO";
  const fileName = `${businessId}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;

  let publicUrl = previewUrl || "";
  let isDemo = true;

  if (supabase) {
    try {
      const { data, error } = await supabase.storage
        .from("business-media")
        .upload(fileName, file, {
          contentType: file.type,
          upsert: false,
        });

      if (!error && data) {
        const { data: urlData } = supabase.storage
          .from("business-media")
          .getPublicUrl(fileName);

        if (urlData?.publicUrl) {
          publicUrl = urlData.publicUrl;
          isDemo = false;
        }
      }
    } catch (err) {
      console.warn("[Storage Service] Supabase upload failed, fallback to local URL:", err);
    }
  }

  if (!publicUrl) {
    publicUrl = mediaType === "VIDEO"
      ? "https://assets.mixkit.co/videos/preview/mixkit-hairdresser-cutting-hair-in-a-salon-41846-large.mp4"
      : "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800";
  }

  return {
    id: `media-${Date.now()}`,
    businessId,
    fileName: file.name,
    fileUrl: publicUrl,
    mediaType,
    mimeType: file.type,
    sizeBytes: file.size,
    status: isDemo ? "demo_published" : "uploaded",
    isDemo,
    createdAt: new Date().toISOString(),
  };
}
