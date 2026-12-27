import "server-only";
import postgres from "postgres";
import { config } from "./config";

const globalForDb = globalThis as unknown as { sql?: postgres.Sql };

function connect(): postgres.Sql {
  // prepare: false keeps it working behind a connection pooler such as Neon's.
  globalForDb.sql ??= postgres(config().DATABASE_URL, { max: 5, prepare: false, onnotice: () => {} });
  return globalForDb.sql;
}

// Connects on first use, so building the app needs no database.
export const sql = new Proxy(connect as unknown as postgres.Sql, {
  apply: (_target, thisArg, args) => Reflect.apply(connect(), thisArg, args),
  get(_target, key) {
    const value = Reflect.get(connect(), key);
    return typeof value === "function" ? value.bind(connect()) : value;
  },
});
