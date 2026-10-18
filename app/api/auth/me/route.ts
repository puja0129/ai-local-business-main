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

  // If user is not logged in, return null/zero state
  if (!sessionEmail) {
    return NextResponse.json({
      user: null,
      hasLiveSession: false,
      isGoogleConnected: false,
      isGoogleOAuthConfigured: isConfigured,
      business: null,
      syncStatus: "disconnected",
      syncMessage: "Please sign in to access your business profile.",
      actionableError: null,
      businessOwner: null,
    });
  }

  const userStore = getStoreForUser(sessionEmail, sessionName);
  const effectiveEmail = sessionEmail;
  const effectiveName =
    sessionName ||
    userStore.userName ||
    (effectiveEmail ? effectiveEmail.split("@")[0] : null);
  const liveToken = await getValidAccessToken(effectiveEmail, sessionToken);
  const business = getStoredBusiness(effectiveEmail);

  const user = {
    name: effectiveName,
    email: effectiveEmail,
    image: session?.user?.image || null,
  };

  return NextResponse.json({
    user,
    hasLiveSession: true,
    isGoogleConnected: true,
    isGoogleOAuthConfigured: isConfigured,
    business,
    syncStatus: userStore.syncStatus,
    syncMessage: userStore.syncMessage,
    actionableError: userStore.actionableError || null,
    businessOwner: {
      name: user.name || "Google User",
      email: user.email || "",
      businessName: business?.name || null,
    },
  });
}
