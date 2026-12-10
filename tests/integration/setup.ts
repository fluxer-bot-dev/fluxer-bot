// Preloaded by `bun run test:integration` before any integration test file.
// Points Prisma at TEST_DATABASE_URL and applies migrations to it.

const testUrl = process.env.TEST_DATABASE_URL;

if (!testUrl) {
  throw new Error(
    "TEST_DATABASE_URL is not set. Point it at a dedicated test database; integration tests delete all rows.",
  );
}

if (testUrl === process.env.DATABASE_URL) {
  throw new Error(
    "TEST_DATABASE_URL must differ from DATABASE_URL; integration tests delete all rows.",
  );
}

process.env.DATABASE_URL = testUrl;

const migrate = Bun.spawnSync(["bunx", "prisma", "migrate", "deploy"], {
  env: process.env,
  stdout: "ignore",
  stderr: "inherit",
});

if (migrate.exitCode !== 0) {
  throw new Error(
    `prisma migrate deploy failed against TEST_DATABASE_URL (exit ${migrate.exitCode})`,
  );
}
