import { auth, isGoogleOAuthConfigured } from "@/lib/auth";
import { NextResponse } from "next/server";
import { getStoredBusiness } from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  const isConfigured = isGoogleOAuthConfigured();
  const userEmail = session?.user?.email || undefined;
  const business = getStoredBusiness(userEmail);

  const user = session?.user || (userEmail ? {
    name: session?.user?.name || userEmail.split("@")[0],
    email: userEmail,
    image: null,
  } : null);

  return NextResponse.json({
    user,
    hasLiveSession: !!session?.user,
    isGoogleConnected: !!session?.user,
    isGoogleOAuthConfigured: isConfigured,
    businessOwner: user ? {
      name: user.name || "Google User",
      email: user.email || "",
      businessName: business.name,
    } : null,
  });
}
