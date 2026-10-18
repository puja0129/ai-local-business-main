// @ts-nocheck
/**
 * Safe Prisma client wrapper resilient to build-time missing generated types.
 */
let PrismaClientConstructor: any;
try {
  const prismaModule = require("@prisma/client");
  PrismaClientConstructor = prismaModule.PrismaClient;
} catch (err: any) {
  console.warn("[prisma] Could not load @prisma/client module:", err?.message);
}

declare global {
  var prisma: any | undefined;
}

function createPrismaClient(): any | null {
  if (!PrismaClientConstructor) return null;
  try {
    return (
      global.prisma ||
      new PrismaClientConstructor({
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

export const prisma =
  clientInstance ||
  new Proxy({} as any, {
    get(_target, prop) {
      if (prop === "$queryRaw") return () => Promise.reject(new Error("Prisma client not connected"));
      return new Proxy({} as any, {
        get(_t, method) {
          if (typeof method === "string" && (method.includes("Many") || method.includes("findMany"))) {
            return () => Promise.resolve([]);
          }
          return () => Promise.resolve(null);
        },
      });
    },
  });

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
