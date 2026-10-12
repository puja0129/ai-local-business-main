import { auth, isGoogleOAuthConfigured } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  const isConfigured = isGoogleOAuthConfigured();

  return NextResponse.json({
    user: session?.user || null,
    isGoogleConnected: !!session?.user,
    isGoogleOAuthConfigured: isConfigured,
  });
}
