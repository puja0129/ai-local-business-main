import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/auth/google
 * Initiates official Google OAuth 2.0 Authorization Code flow.
 * Redirects the browser to Google login, or returns the OAuth initiation URL for API clients.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "localhost:3000";
  const protocol = request.headers.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  const origin = `${protocol}://${host}`;

  const signinUrl = `${origin}/api/auth/signin/google?callbackUrl=${encodeURIComponent(callbackUrl)}`;

  const accept = request.headers.get("accept") || "";
  if (accept.includes("application/json") || searchParams.get("json") === "true") {
    const clientId = process.env.AUTH_GOOGLE_ID || process.env.GOOGLE_CLIENT_ID || "";
    const redirectUri =
      process.env.GOOGLE_REDIRECT_URI ||
      (origin.includes("localhost")
        ? "http://localhost:3000/api/auth/callback/google"
        : "https://local-business-main-dusky.vercel.app/api/auth/callback/google");
    const scope =
      process.env.GOOGLE_OAUTH_SCOPES ||
      "openid email profile https://www.googleapis.com/auth/business.manage";

    return NextResponse.json({
      authUrl: signinUrl,
      directGoogleOAuthUrl: `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&access_type=offline&prompt=select_account`,
      scopes: scope.split(" "),
      redirectUri,
    });
  }

  return NextResponse.redirect(signinUrl);
}
