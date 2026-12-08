import { PrismaClient } from "@prisma/client";

function getPooledDatabaseUrl(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.endsWith(".pooler.supabase.com")) {
      // Runtime API queries should use Supabase Supavisor Transaction Mode (port 6543)
      // to avoid exhausting the 15-connection Session Mode cap (EMAXCONNSESSION).
      if (!parsed.port || parsed.port === "5432") {
        parsed.port = "6543";
      }
      if (!parsed.searchParams.has("pgbouncer")) {
        parsed.searchParams.set("pgbouncer", "true");
      }
      if (!parsed.searchParams.has("connection_limit")) {
        parsed.searchParams.set("connection_limit", "5");
      }
      if (!parsed.searchParams.has("pool_timeout")) {
        parsed.searchParams.set("pool_timeout", "30");
      }
      if (!parsed.searchParams.has("connect_timeout")) {
        parsed.searchParams.set("connect_timeout", "30");
      }
      return parsed.toString();
    }
  } catch {
    return rawUrl;
  }
  return rawUrl;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const effectiveDatabaseUrl = getPooledDatabaseUrl(process.env.DATABASE_URL);

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(effectiveDatabaseUrl ? { datasources: { db: { url: effectiveDatabaseUrl } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
