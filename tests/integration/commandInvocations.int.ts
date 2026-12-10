import { afterAll, beforeEach, expect, test } from "bun:test";
import { recordCommandInvocation } from "../../src/data/commandInvocations.js";
import { disconnectDb } from "../../src/db/client.js";
import { prisma, resetDb } from "./db.js";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await disconnectDb();
});

test("recordCommandInvocation stores every field", async () => {
  const before = new Date();

  await recordCommandInvocation({
    command: "ping",
    guildId: "guild-1",
    channelId: "channel-1",
    userId: "user-1",
  });

  const rows = await prisma.commandInvocation.findMany();
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    command: "ping",
    guildId: "guild-1",
    channelId: "channel-1",
    userId: "user-1",
  });
  expect(rows[0]?.createdAt.getTime()).toBeGreaterThanOrEqual(
    before.getTime() - 1000,
  );
});

test("recordCommandInvocation stores null for missing optional fields", async () => {
  await recordCommandInvocation({ command: "ping", channelId: "dm-channel" });

  const row = await prisma.commandInvocation.findFirstOrThrow();
  expect(row.guildId).toBeNull();
  expect(row.userId).toBeNull();
});

test("recordCommandInvocation appends one row per call", async () => {
  await recordCommandInvocation({ command: "ping", channelId: "c" });
  await recordCommandInvocation({ command: "6", channelId: "c" });

  const commands = await prisma.commandInvocation.findMany({
    orderBy: { id: "asc" },
    select: { command: true },
  });
  expect(commands.map((c) => c.command)).toEqual(["ping", "6"]);
});
