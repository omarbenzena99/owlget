// Postgres connection for the Owlget Vercel backend.
//
// One `pg` Pool per function instance (max 1 connection — Vercel
// functions are short-lived and Neon's pooled endpoint multiplexes),
// created lazily from DATABASE_URL (Neon or Supabase connection
// string; Neon's string already carries `?sslmode=require`, which the
// pg driver honours). The schema self-provisions: the idempotent DDL
// in ./ddl.js runs once per cold start, so a brand-new Neon database
// works with zero manual setup.

import { Pool } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import * as schema from "./schema.js";
import { DDL_STATEMENTS } from "./ddl.js";

export type Db = NodePgDatabase<typeof schema>;

let instance: Db | null = null;
let testInstance: Db | null = null;
let schemaPromise: Promise<void> | null = null;

export function getDb(): Db {
  if (testInstance) return testInstance;
  if (!instance) {
    const url = process.env.DATABASE_URL;
    if (!url || url.trim().length === 0) {
      throw new Error(
        "DATABASE_URL is not set on this deployment, so Owlget's database is not connected yet. " +
          "Create a free Neon (or Supabase) Postgres database and add its connection string as DATABASE_URL " +
          "in Vercel → Project → Settings → Environment Variables, then redeploy.",
      );
    }
    const pool = new Pool({ connectionString: url, max: 1 });
    instance = drizzle(pool, { schema });
  }
  return instance;
}

/** Runs the idempotent schema DDL once per process (cold start). */
export function ensureSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const db = getDb();
      for (const stmt of DDL_STATEMENTS) {
        await db.execute(sql.raw(stmt));
      }
    })().catch((err) => {
      // Allow a later request to retry provisioning.
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

/** Test hook: swap in an in-memory database (used by tests/backend.test.ts). */
export function __setDbForTests(db: Db | null): void {
  testInstance = db;
  schemaPromise = null;
  // Tests keep the private-artifact rule (a guest call is the owner).
  // Production never sets this, so a logged-out visitor is a guest.
  if (db) process.env.OWLGET_GUEST_IS_OWNER = "1";
}
