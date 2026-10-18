import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listAccounts, GBPApiError } from "@/lib/google-business";
import { getValidAccessToken, getStoreForUser } from "@/lib/business-store";

export const dynamic = "force-dynamic";

/**
 * GET /api/business/accounts
 * Retrieves accessible Google Business Profile accounts for the authenticated user.
 * Communicates directly with the official Google Account Management API:
 * https://mybusinessaccountmanagement.googleapis.com/v1/accounts
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const sessionEmail = session?.user?.email;
    const sessionToken = (session as any)?.accessToken;

    // Strict multi-tenant security: 401 if unauthenticated
    if (!sessionEmail) {
      return NextResponse.json(
        {
          error: "Authentication required. Please sign in with Google.",
          accounts: [],
          totalAccounts: 0,
        },
        { status: 401 }
      );
    }

    const liveToken = await getValidAccessToken(sessionEmail, sessionToken);

    if (!liveToken) {
      return NextResponse.json(
        {
          error: "No Google OAuth access token found. Please sign in with Google to grant Business Profile permissions.",
          accounts: [],
          totalAccounts: 0,
          status: "no_token",
        },
        { status: 401 }
      );
    }

    try {
      const accounts = await listAccounts(liveToken);

      if (!accounts || accounts.length === 0) {
        return NextResponse.json({
          success: true,
          accounts: [],
          totalAccounts: 0,
          status: "no_accounts",
          message: `Google Account (${sessionEmail}) has no registered Google Business Profile accounts. Visit https://business.google.com to create or claim your profile.`,
        });
      }

      return NextResponse.json({
        success: true,
        accounts,
        totalAccounts: accounts.length,
        status: "success",
        userEmail: sessionEmail,
      });
    } catch (apiErr: any) {
      console.warn("[GET /api/business/accounts] Google API notice:", apiErr?.message || apiErr);

      const statusCode = apiErr?.statusCode || 500;
      const userFriendlyMessage =
        apiErr?.getUserFriendlyMessage?.() ||
        apiErr?.message ||
        "Failed to retrieve Google Business Profile accounts.";

      return NextResponse.json(
        {
          error: userFriendlyMessage,
          accounts: [],
          totalAccounts: 0,
          statusCode,
          reason: apiErr?.reason || "API_ERROR",
          helpUrl: apiErr?.helpUrl || "https://business.google.com",
        },
        { status: statusCode }
      );
    }
  } catch (error: any) {
    console.error("[GET /api/business/accounts] Unhandled error:", error);
    return NextResponse.json(
      {
        error: error?.message || "Failed to process request.",
        accounts: [],
        totalAccounts: 0,
      },
      { status: 500 }
    );
  }
}
