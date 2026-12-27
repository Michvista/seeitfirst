import "server-only";
import postgres from "postgres";
import { config } from "./config";

const globalForDb = globalThis as unknown as { sql?: postgres.Sql };

// prepare: false keeps it working behind a connection pooler such as Neon's.
export const sql: postgres.Sql =
  globalForDb.sql ??
  (globalForDb.sql = postgres(config().DATABASE_URL, {
    max: 5,
    prepare: false,
    onnotice: () => {},
  }));
