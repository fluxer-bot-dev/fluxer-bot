import "dotenv/config";
import { defineConfig } from "prisma/config";

// `prisma generate` runs without a database (e.g. during the Docker build),
// so DATABASE_URL is read leniently here. Commands that need a connection
// (migrate, studio) fail with a clear error if it is unset.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
