import * as nextEnv from "@next/env";

const loadEnvConfig =
  nextEnv.loadEnvConfig ||
  (nextEnv.default && nextEnv.default.loadEnvConfig);

if (loadEnvConfig) {
  loadEnvConfig(process.cwd());
}

const databaseUrl = process.env.DATABASE_URL || process.env.DRIZZLE_DB_URL;

if (!databaseUrl) {
  throw new Error(
    "Missing DATABASE_URL (or DRIZZLE_DB_URL) environment variable for Drizzle Kit."
  );
}

/** @type { import("drizzle-kit").Config } */
export default {
  schema: "./lib/db/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
};
