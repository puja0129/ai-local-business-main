import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

// Browser & general client (uses anon key — RLS enforced)
export const supabase =
  isSupabaseConfigured()
    ? createClient(supabaseUrl, supabaseAnonKey)
    : (null as unknown as ReturnType<typeof createClient>);

// Server-side admin client (uses service role — bypasses RLS)
// ONLY use in server-side code (API routes, background workers)
export function createAdminClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set or NEXT_PUBLIC_SUPABASE_URL is missing");
  }
  return createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });
}

// Check if Supabase service role is configured
export function isSupabaseServiceRoleConfigured(): boolean {
  return !!(
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    process.env.SUPABASE_SERVICE_ROLE_KEY.trim() !== ""
  );
}

// Check if Supabase is configured
export function isSupabaseConfigured(): boolean {
  return !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.NEXT_PUBLIC_SUPABASE_URL.trim() !== "" &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.trim() !== ""
  );
}

export interface SupabaseHealthStatus {
  status: "CONNECTED" | "NEEDS_CONFIGURATION" | "PERMISSION_REQUIRED" | "ERROR";
  message: string;
}

export async function checkSupabaseHealth(): Promise<SupabaseHealthStatus> {
  if (!isSupabaseConfigured()) {
    const missing: string[] = [];
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
    return {
      status: "NEEDS_CONFIGURATION",
      message: `Missing required credentials: ${missing.join(", ")}`,
    };
  }

  try {
    const client = supabase || createClient(supabaseUrl, supabaseAnonKey);
    // Ping with a lightweight query
    const { error } = await client.from("businesses").select("id").limit(1);

    if (error) {
      // If table doesn't exist yet, it still contacted Supabase Postgres!
      if (error.code === "42P01" || error.message.includes("does not exist")) {
        return {
          status: "CONNECTED",
          message: "Connected to Supabase project (Database tables pending migration).",
        };
      }
      return {
        status: "ERROR",
        message: `Supabase query error (${error.code || "Postgres"}): ${error.message}`,
      };
    }

    return {
      status: "CONNECTED",
      message: "Connected & Active: Supabase PostgreSQL database reachable and responsive.",
    };
  } catch (error: any) {
    return {
      status: "ERROR",
      message: error?.message || "Failed to reach Supabase endpoint.",
    };
  }
}

