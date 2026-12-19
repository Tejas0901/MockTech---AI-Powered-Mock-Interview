import { randomBytes, randomUUID, scrypt } from "crypto";
import * as nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

const loadEnvConfig =
  nextEnv.loadEnvConfig || (nextEnv.default && nextEnv.default.loadEnvConfig);

if (loadEnvConfig) {
  loadEnvConfig(process.cwd());
}

const databaseUrl = process.env.DATABASE_URL || process.env.DRIZZLE_DB_URL;

if (!databaseUrl) {
  console.error(
    "Missing DATABASE_URL (or DRIZZLE_DB_URL) environment variable."
  );
  process.exit(1);
}

const sql = neon(databaseUrl);

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => {
      if (err) reject(err);
      else resolve(`scrypt:${salt}:${key.toString("hex")}`);
    });
  });
}

const DEMO_USERS = [
  {
    name: "MockTech Admin",
    email: "admin@mocktech.dev",
    password: "Admin@MockTech2026",
    role: "admin",
  },
  {
    name: "Demo Candidate",
    email: "demo@mocktech.dev",
    password: "MockTech@2026",
    role: "user",
  },
  {
    name: "Alex Rivera",
    email: "alex@mocktech.dev",
    password: "AlexDev@2026",
    role: "user",
  },
];

async function seedDemoUsers() {
  for (const account of DEMO_USERS) {
    const email = account.email.toLowerCase();
    const existing = await sql(
      `SELECT id FROM "users" WHERE email = $1 LIMIT 1`,
      [email]
    );

    const passwordHash = await hashPassword(account.password);

    if (existing.length > 0) {
      await sql(
        `UPDATE "users" SET name = $1, "passwordHash" = $2, role = $3, "isActive" = true, "updatedAt" = NOW() WHERE email = $4`,
        [account.name, passwordHash, account.role, email]
      );
      console.log(`Updated existing ${account.role} user: ${email}`);
    } else {
      await sql(
        `INSERT INTO "users" (id, name, email, "passwordHash", role, "isActive") VALUES ($1, $2, $3, $4, $5, true)`,
        [randomUUID(), account.name, email, passwordHash, account.role]
      );
      console.log(`Created ${account.role} user: ${email}`);
    }
  }
}

seedDemoUsers()
  .then(() => {
    console.log("Demo and admin users seeded successfully.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Failed to seed demo users:", error);
    process.exit(1);
  });
