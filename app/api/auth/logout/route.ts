import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/logout
 * Logs out the currently authenticated user and clears all secure session cookies.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const userEmail = session?.user?.email;

    const response = NextResponse.json({
      success: true,
      message: userEmail ? `Logged out ${userEmail} successfully.` : "Logged out successfully.",
      user: null,
    });

    // Clear session cookies across development and production prefixes
    const cookiesToClear = [
      "authjs.session-token",
      "__Secure-authjs.session-token",
      "next-auth.session-token",
      "__Secure-next-auth.session-token",
      "authjs.csrf-token",
      "__Host-authjs.csrf-token",
      "next-auth.csrf-token",
      "authjs.callback-url",
      "__Secure-authjs.callback-url",
      "next-auth.callback-url",
      "authjs.state",
      "authjs.pkce.code_verifier",
    ];

    cookiesToClear.forEach((name) => {
      response.cookies.set(name, "", {
        path: "/",
        expires: new Date(0),
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      });
    });

    return response;
  } catch (error: any) {
    console.error("[POST /api/auth/logout] Error:", error);
    return NextResponse.json(
      { error: "Logout failed: " + (error?.message || "Unknown error") },
      { status: 500 }
    );
  }
}
