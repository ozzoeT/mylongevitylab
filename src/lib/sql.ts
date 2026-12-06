import "server-only";
import path from "node:path";

// Minimal SQL client shared by Postgres (Neon, in production) and PGlite (embedded Postgres, for local development).
// Both speak the same SQL with $1, $2… placeholders, so the queries in db.ts run unchanged on either.

type Row = Record<string, unknown>;

export interface Sql {
  query<T = Row>(text: string, params?: unknown[]): Promise<T[]>;
  /** Runs several statements without parameters (schema setup). */
  exec(text: string): Promise<void>;
  /** Runs `fn` inside a transaction: everything is committed together or rolled back on error. */
  tx<R>(fn: (q: Pick<Sql, "query">) => Promise<R>): Promise<R>;
}

async function postgresClient(url: string): Promise<Sql> {
  const { Pool } = (await import("pg")).default;
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  const pool = new Pool({ connectionString: url, ssl: local ? undefined : { rejectUnauthorized: true }, max: 5 });
  return {
    async query(text, params) {
      return (await pool.query(text, params)).rows;
    },
    async exec(text) {
      await pool.query(text);
    },
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await fn({ query: async (text, params) => (await client.query(text, params)).rows });
        await client.query("COMMIT");
        return result;
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      } finally {
        client.release();
      }
    },
  } as Sql;
}

async function pgliteClient(dir: string): Promise<Sql> {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = await PGlite.create(dir);
  return {
    async query(text, params) {
      return (await db.query(text, params)).rows;
    },
    async exec(text) {
      await db.exec(text);
    },
    async tx(fn) {
      return db.transaction((t) => fn({ query: async (text: string, params?: unknown[]) => (await t.query(text, params)).rows as never }) as never);
    },
  } as Sql;
}

export const LOCAL_DB_DIR = path.join(process.cwd(), "data", "pglite");

// One client per server process (kept on globalThis so dev hot reloads don't open new connections).
const g = globalThis as unknown as { __sql?: Promise<Sql> };

export function sqlClient(): Promise<Sql> {
  g.__sql ??= process.env.DATABASE_URL ? postgresClient(process.env.DATABASE_URL) : pgliteClient(LOCAL_DB_DIR);
  return g.__sql;
}
