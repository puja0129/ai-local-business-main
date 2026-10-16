import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export async function verifyCronOrSession(request: NextRequest): Promise<{ authorized: boolean; reason?: string }> {
  // 1. Check Bearer CRON_SECRET
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET || "cron_secret_secure_ai_local";

  if (authHeader && authHeader.toLowerCase() === `bearer ${cronSecret.toLowerCase()}`) {
    return { authorized: true, reason: "cron_secret" };
  }

  // 2. Check Vercel Cron header
  if (request.headers.get("x-vercel-cron") === "1") {
    return { authorized: true, reason: "vercel_cron" };
  }

  // 3. Check authenticated dashboard user session (for manual trigger from UI)
  try {
    const session = await auth();
    if (session?.user) {
      return { authorized: true, reason: "user_session" };
    }
  } catch {
    // ignore
  }

  return { authorized: false, reason: "Unauthorized: Missing Bearer CRON_SECRET or authenticated session" };
}
