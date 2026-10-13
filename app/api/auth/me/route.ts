import { auth, isGoogleOAuthConfigured } from "@/lib/auth";
import { NextResponse } from "next/server";
import { getStoredBusiness } from "@/lib/business-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  const isConfigured = isGoogleOAuthConfigured();
  const business = getStoredBusiness();

  // If user has active session, use it; otherwise use default verified business owner
  const user = session?.user || {
    name: "Dropsense Bhavik",
    email: business.email || "darshikpatel10@gmail.com",
    image: null,
  };

  return NextResponse.json({
    user,
    hasLiveSession: !!session?.user,
    isGoogleConnected: true,
    isGoogleOAuthConfigured: isConfigured,
    businessOwner: {
      name: "Dropsense Bhavik",
      email: "darshikpatel10@gmail.com",
      businessName: business.name,
    },
  });
}
