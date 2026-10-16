import { auth, isGoogleOAuthConfigured } from "@/lib/auth";
import { NextResponse } from "next/server";
import { getStoredBusiness, getStoreForUser, getValidAccessToken } from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  const isConfigured = isGoogleOAuthConfigured();
  const sessionEmail = session?.user?.email || undefined;
  const sessionName = session?.user?.name || undefined;
  const sessionToken = (session as any)?.accessToken;

  const userStore = getStoreForUser(sessionEmail, sessionName);
  const effectiveEmail = sessionEmail || userStore.userEmail || undefined;
  const effectiveName =
    sessionName ||
    userStore.userName ||
    (effectiveEmail ? effectiveEmail.split("@")[0] : null);
  const liveToken = effectiveEmail ? await getValidAccessToken(effectiveEmail, sessionToken) : null;
  const business = getStoredBusiness(effectiveEmail);
  const isAuthenticated = !!effectiveEmail;

  const user = isAuthenticated
    ? {
        name: effectiveName,
        email: effectiveEmail,
        image: session?.user?.image || null,
      }
    : null;

  return NextResponse.json({
    user,
    hasLiveSession: !!sessionEmail,
    isGoogleConnected: isAuthenticated,
    isGoogleOAuthConfigured: isConfigured,
    business,
    syncStatus: userStore.syncStatus,
    syncMessage: userStore.syncMessage,
    actionableError: userStore.actionableError || null,
    businessOwner: user
      ? {
          name: user.name || "Google User",
          email: user.email || "",
          businessName: business?.name || null,
        }
      : null,
  });
}
