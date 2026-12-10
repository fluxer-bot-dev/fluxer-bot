import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

type PrismaGlobal = typeof globalThis & {
  prisma?: PrismaClient;
};

const prismaGlobal = globalThis as PrismaGlobal;

// Prisma 7 connects through a driver adapter instead of a bundled query
// engine. The adapter reads DATABASE_URL when the client is created (hence
// dotenv above), but opens its pg pool only on first connect, so a missing
// DATABASE_URL is still reported by connectDb() below.
function createPrismaClient(): PrismaClient {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter });
}

export const prisma = prismaGlobal.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  prismaGlobal.prisma = prisma;
}

export async function connectDb(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    console.error(
      "Missing DATABASE_URL. Set it in your environment or .env file.",
    );
    throw new Error("Missing DATABASE_URL");
  }

  try {
    await prisma.$connect();
  } catch (error) {
    console.error("Failed to connect to database:", error);
    throw error;
  }
}

export async function disconnectDb(): Promise<void> {
  try {
    await prisma.$disconnect();
  } catch (error) {
    console.error("Failed to disconnect from database:", error);
  }
}
