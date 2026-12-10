import { prisma } from "../../src/db/client.js";

export { prisma };

export async function resetDb(): Promise<void> {
  await prisma.$executeRaw`TRUNCATE TABLE "GuildSettings", "CommandInvocation" RESTART IDENTITY`;
}

// The prefix cache in src/data/guildSettings.ts lives for the whole run,
// so each test uses fresh guild IDs instead of relying on a cleared cache.
export function uniqueGuildId(): string {
  return `guild-${crypto.randomUUID()}`;
}
