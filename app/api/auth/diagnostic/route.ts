import { NextResponse } from "next/server";
import { auth, isGoogleOAuthConfigured } from "@/lib/auth";
import {
  getUserCredentials,
  getValidAccessToken,
  refreshUserAccessToken,
  getStoredLocations,
  getStoredBusiness,
  getStoreForUser,
} from "@/lib/business-store";

export const dynamic = "force-dynamic";

/**
 * STEP 3: Protected Authentication Diagnostic Endpoint
 * Reports non-sensitive diagnostic info to pinpoint the exact failure stage
 * of Google OAuth and Google Business Profile APIs.
 *
 * NEVER exposes client secrets, raw access tokens, or refresh tokens.
 */
export async function GET() {
  try {
    const session = await auth();
    const isConfigured = isGoogleOAuthConfigured();
    const sessionEmail = session?.user?.email || undefined;
    const sessionName = session?.user?.name || undefined;
    const sessionToken = (session as any)?.accessToken;

    const userStore = getStoreForUser(sessionEmail, sessionName);
    const effectiveEmail = sessionEmail || userStore.userEmail || undefined;
    const effectiveName = sessionName || userStore.userName || (effectiveEmail ? effectiveEmail.split("@")[0] : null);
    const isAuthenticated = !!effectiveEmail;
    const creds = effectiveEmail ? getUserCredentials(effectiveEmail) : null;

    // 1. Token Inspection (sanitized)
    const hasStoredCredentials = !!creds;
    const hasAccessToken = !!(creds?.accessToken || sessionToken);
    const hasRefreshToken = !!creds?.refreshToken;
    const expiresAtUnix = creds?.expiresAt;
    const isTokenExpired = expiresAtUnix
      ? Date.now() >= expiresAtUnix * 1000
      : false;
    const expiresAtReadable = expiresAtUnix
      ? new Date(expiresAtUnix * 1000).toISOString()
      : null;

    // 2. Scope Verification
    const grantedScope = creds?.scope || "";
    const hasGBPManageScope =
      grantedScope.includes("https://www.googleapis.com/auth/business.manage") ||
      grantedScope.includes("business.manage");

    // 3. Token Refresh Test (without exposing tokens)
    let tokenRefreshResult: {
      tested: boolean;
      success: boolean;
      message: string;
    } = {
      tested: false,
      success: false,
      message: hasRefreshToken
        ? "Refresh token present in secure store."
        : "No refresh token available. User must re-authenticate with prompt=consent.",
    };

    if (effectiveEmail && hasRefreshToken && isTokenExpired) {
      try {
        const refreshed = await refreshUserAccessToken(effectiveEmail);
        tokenRefreshResult = {
          tested: true,
          success: !!refreshed,
          message: refreshed
            ? "Token successfully refreshed."
            : "Token refresh attempt returned no new token.",
        };
      } catch (e: any) {
        tokenRefreshResult = {
          tested: true,
          success: false,
          message: `Token refresh failed: ${e?.message || e}`,
        };
      }
    }

    // 4. Live Google Business Profile API Test (Account Management API)
    let liveToken = effectiveEmail
      ? await getValidAccessToken(effectiveEmail, sessionToken)
      : sessionToken;

    let accountManagementApiTest: {
      tested: boolean;
      httpStatus: number | null;
      success: boolean;
      errorReason: string | null;
      sanitizedError: string | null;
    } = {
      tested: false,
      httpStatus: null,
      success: false,
      errorReason: null,
      sanitizedError: null,
    };

    if (liveToken) {
      try {
        const response = await fetch(
          "https://mybusinessaccountmanagement.googleapis.com/v1/accounts",
          {
            headers: {
              Authorization: `Bearer ${liveToken}`,
              "Content-Type": "application/json",
            },
          }
        );

        accountManagementApiTest.tested = true;
        accountManagementApiTest.httpStatus = response.status;

        if (response.ok) {
          accountManagementApiTest.success = true;
        } else {
          accountManagementApiTest.success = false;
          const errorBody = await response.json().catch(() => ({}));
          const errorInfo = errorBody?.error?.details?.find(
            (d: any) => d["@type"] === "type.googleapis.com/google.rpc.ErrorInfo"
          );
          accountManagementApiTest.errorReason =
            errorInfo?.reason || errorBody?.error?.status || "UNKNOWN_ERROR";
          accountManagementApiTest.sanitizedError =
            errorBody?.error?.message || response.statusText;
        }
      } catch (err: any) {
        accountManagementApiTest.tested = true;
        accountManagementApiTest.success = false;
        accountManagementApiTest.sanitizedError = err?.message || "Network error contacting Google API";
      }
    }

    // 5. Locations and Data Discovery
    const locations = effectiveEmail ? getStoredLocations(effectiveEmail) : [];
    const activeBusiness = effectiveEmail ? getStoredBusiness(effectiveEmail) : null;

    // 6. Stage Analysis & Clear Recommendation
    let failingStage = "none";
    let recommendation = "All systems operational.";

    if (!isConfigured) {
      failingStage = "google_client_config";
      recommendation = "AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET must be configured in .env.local.";
    } else if (!isAuthenticated) {
      failingStage = "user_authentication";
      recommendation = "User is not signed in. Click 'Sign In with Google' to authenticate.";
    } else if (!hasGBPManageScope) {
      failingStage = "gbp_scope_missing";
      recommendation =
        "The Google account is connected, but the 'business.manage' OAuth scope is missing. Ensure the Google Cloud OAuth app has your email under 'Test users' and re-authorize with consent.";
    } else if (accountManagementApiTest.httpStatus === 403) {
      failingStage = "google_api_403";
      if (accountManagementApiTest.errorReason === "ACCESS_TOKEN_SCOPE_INSUFFICIENT") {
        recommendation =
          "Google rejected the token: ACCESS_TOKEN_SCOPE_INSUFFICIENT. Re-authorize your session to include business.manage scope.";
      } else if (accountManagementApiTest.errorReason === "SERVICE_DISABLED") {
        recommendation =
          "Google My Business Account Management API is disabled on your Google Cloud project. Enable it in the Google Cloud Console.";
      } else {
        recommendation =
          "Google returned 403 PERMISSION_DENIED. Make sure your account has Owner/Manager access on business.google.com and the Business Profile API is approved.";
      }
    } else if (locations.length === 0) {
      failingStage = "no_locations_found";
      recommendation =
        "Google API connected, but 0 business locations were returned. Create or verify a listing on business.google.com with this Google account.";
    }

    return NextResponse.json({
      timestamp: new Date().toISOString(),
      session: {
        isAuthenticated,
        hasLiveSession: !!sessionEmail,
        userEmail: effectiveEmail || null,
        userName: effectiveName || null,
        userImage: session?.user?.image || null,
      },
      configuration: {
        isGoogleOAuthConfigured: isConfigured,
        redirectUri: process.env.GOOGLE_REDIRECT_URI || "http://localhost:3000/api/auth/callback/google",
      },
      token: {
        hasAccessToken,
        hasRefreshToken,
        isExpired: isTokenExpired,
        expiresAt: expiresAtReadable,
        scope: grantedScope || null,
        hasBusinessManageScope: hasGBPManageScope,
        refreshTest: tokenRefreshResult,
      },
      googleApiTest: {
        accountManagementApi: accountManagementApiTest,
      },
      discovery: {
        accessibleAccountCount: locations.length > 0 ? 1 : 0,
        accessibleLocationCount: locations.length,
        selectedLocationId: activeBusiness?.id || null,
        selectedLocationName: activeBusiness?.name || null,
        lastSyncedAt: userStore?.lastSyncedAt || null,
        syncStatus: userStore?.syncStatus || "pending",
        syncMessage: userStore?.syncMessage || null,
      },
      diagnostics: {
        failingStage,
        recommendation,
      },
    });
  } catch (error: any) {
    console.error("[Diagnostic API] Error:", error);
    return NextResponse.json(
      { error: "Internal diagnostic error", details: error?.message },
      { status: 500 }
    );
  }
}
