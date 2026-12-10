import { afterAll, beforeEach, expect, test } from "bun:test";
import {
  clearGuildPrefix,
  getGuildPrefix,
  getGuildSettings,
  setGuildPrefix,
  upsertGuildSettings,
} from "../../src/data/guildSettings.js";
import { disconnectDb } from "../../src/db/client.js";
import { prisma, resetDb, uniqueGuildId } from "./db.js";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await disconnectDb();
});

test("getGuildSettings returns null for an unknown guild", async () => {
  expect(await getGuildSettings(uniqueGuildId())).toBeNull();
});

test("upsertGuildSettings with only a guild ID creates default settings", async () => {
  const guildId = uniqueGuildId();

  const created = await upsertGuildSettings({ guildId });

  expect(created).toMatchObject({
    guildId,
    prefix: "!",
    locale: null,
    timezone: null,
  });
  expect(await getGuildSettings(guildId)).toEqual(created);
});

test("upsertGuildSettings with only a guild ID returns the existing row on repeat", async () => {
  const guildId = uniqueGuildId();
  await upsertGuildSettings({ guildId, prefix: "?" });

  const again = await upsertGuildSettings({ guildId });

  expect(again.prefix).toBe("?");
  expect(await prisma.guildSettings.count({ where: { guildId } })).toBe(1);
});

test("concurrent creates for the same guild all resolve to one row", async () => {
  const guildId = uniqueGuildId();

  const results = await Promise.all(
    Array.from({ length: 5 }, () => upsertGuildSettings({ guildId })),
  );

  for (const settings of results) {
    expect(settings.guildId).toBe(guildId);
  }
  expect(await prisma.guildSettings.count({ where: { guildId } })).toBe(1);
});

test("upsertGuildSettings updates only the fields given", async () => {
  const guildId = uniqueGuildId();
  const created = await upsertGuildSettings({
    guildId,
    prefix: "$",
    locale: "en-GB",
    timezone: "Europe/London",
  });

  const updated = await upsertGuildSettings({ guildId, prefix: "%" });

  expect(updated).toMatchObject({
    prefix: "%",
    locale: "en-GB",
    timezone: "Europe/London",
  });
  expect(updated.createdAt).toEqual(created.createdAt);
  expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(
    created.updatedAt.getTime(),
  );
});

test("upsertGuildSettings clears a field set to null", async () => {
  const guildId = uniqueGuildId();
  await upsertGuildSettings({ guildId, locale: "fr-FR" });

  const updated = await upsertGuildSettings({ guildId, locale: null });

  expect(updated.locale).toBeNull();
});

test("getGuildPrefix returns null for a guild with no settings", async () => {
  expect(await getGuildPrefix(uniqueGuildId())).toBeNull();
});

test("getGuildPrefix reads a prefix stored in the database", async () => {
  const guildId = uniqueGuildId();
  await prisma.guildSettings.create({ data: { guildId, prefix: ">>" } });

  expect(await getGuildPrefix(guildId)).toBe(">>");
});

test("setGuildPrefix persists the prefix and getGuildPrefix sees it", async () => {
  const guildId = uniqueGuildId();
  // Cache a miss first, so the test shows setGuildPrefix refreshes the cache.
  expect(await getGuildPrefix(guildId)).toBeNull();

  await setGuildPrefix(guildId, "?");

  expect(await getGuildPrefix(guildId)).toBe("?");
  expect((await getGuildSettings(guildId))?.prefix).toBe("?");
});

test("clearGuildPrefix stores the default prefix", async () => {
  const guildId = uniqueGuildId();
  await setGuildPrefix(guildId, "?");

  await clearGuildPrefix(guildId, "!");

  expect((await getGuildSettings(guildId))?.prefix).toBe("!");
  expect(await getGuildPrefix(guildId)).toBe("!");
});
