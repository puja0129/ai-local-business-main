import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/auth/google/callback
 * Handles Google OAuth 2.0 authorization code callback.
 * Forwards code and state verification to NextAuth provider handler.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "localhost:3000";
  const protocol = request.headers.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  const origin = `${protocol}://${host}`;

  const forwardUrl = new URL(`${origin}/api/auth/callback/google`);
  url.searchParams.forEach((value, key) => {
    forwardUrl.searchParams.set(key, value);
  });

  return NextResponse.redirect(forwardUrl.toString());
}
