import { readFile } from "node:fs/promises";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  // Builds without a database (e.g. before one is connected) skip this step.
  if (process.argv.includes("--if-configured")) {
    console.log("No DATABASE_URL, so the database was not updated");
    process.exit(0);
  }
  throw new Error("Set DATABASE_URL first");
}
const sql = postgres(url, { max: 1, onnotice: () => {} });
await sql.unsafe(await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"));
await sql.end();
console.log("Database is up to date");
