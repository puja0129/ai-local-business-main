import { PrismaClient } from "@prisma/client";

declare global {
  var prisma: PrismaClient | undefined;
}

function createPrismaClient(): PrismaClient | null {
  try {
    return (
      global.prisma ||
      new PrismaClient({
        log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
      })
    );
  } catch (err: any) {
    console.warn("[prisma] PrismaClient initialization notice (running in store mode):", err?.message);
    return null;
  }
}

const clientInstance = createPrismaClient();
if (clientInstance && process.env.NODE_ENV !== "production") {
  global.prisma = clientInstance;
}

export const prisma = (clientInstance ||
  new Proxy({} as any, {
    get(_target, prop) {
      if (prop === "$queryRaw") return () => Promise.reject(new Error("Prisma client not connected"));
      return new Proxy({} as any, {
        get() {
          return () => Promise.resolve(null);
        },
      });
    },
  })) as PrismaClient;

/**
 * Check if the PostgreSQL database connection is active and healthy.
 */
export async function isDatabaseConnected(): Promise<boolean> {
  if (!process.env.DATABASE_URL || !clientInstance) return false;
  try {
    await clientInstance.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    return false;
  }
}
