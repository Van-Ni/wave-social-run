import { existsSync } from "node:fs";
import path from "node:path";
import { db } from "../src/lib/db";

function loadDotEnvIfPresent(): void {
  const envPath = path.resolve(process.cwd(), ".env");
  if (existsSync(envPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  }
}

async function main(): Promise<void> {
  loadDotEnvIfPresent();

  if (!process.env.DATABASE_URL) {
    console.error(
      "DATABASE_URL is not configured. Create a .env file from .env.example and set your Neon PostgreSQL Pooled connection URL.",
    );
    process.exitCode = 1;
    return;
  }

  if (!process.env.DIRECT_URL) {
    console.warn(
      "Warning: DIRECT_URL is not set in .env. Set your Neon Direct (unpooled) connection URL before running Prisma migrations.",
    );
  }

  try {
    await db.$queryRaw`SELECT 1`;
    const tables = await db.$queryRaw<Array<{ table_name: string }>>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN ('admins', 'events', 'registrations')
      ORDER BY table_name ASC
    `;

    console.log("Database connection succeeded (PostgreSQL).");
    console.log(
      `Detected WAVE tables (${tables.length}/3): ${
        tables.map((t) => t.table_name).join(", ") || "none (run migration first)"
      }`,
    );
  } catch {
    console.error(
      "Database connection failed. Verify DATABASE_URL, SSL mode (?sslmode=require), and network access to Neon PostgreSQL.",
    );
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}

void main();

