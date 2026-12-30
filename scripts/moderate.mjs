// Read the problems people reported, and stop someone taking visits.
//   npm run moderate                  the last 50 reports
//   npm run moderate ban <username>
//   npm run moderate unban <username>
import postgres from "postgres";

const [command = "list", username] = process.argv.slice(2);
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL first");
const sql = postgres(process.env.DATABASE_URL, { max: 1 });

try {
  if (command === "list") {
    const flags = await sql`
      select f.created_at, u.username as by, f.reason, v.id as visit, v.status, v.area,
        r.username as renter, w.username as viewer, w.banned_at is not null as viewer_banned
      from flags f join users u on u.id = f.user_id join visits v on v.id = f.visit_id
      join users r on r.id = v.renter_id left join users w on w.id = v.viewer_id
      order by f.created_at desc limit 50`;
    for (const f of flags) {
      const viewer = f.viewer ? `@${f.viewer}${f.viewer_banned ? " (banned)" : ""}` : "nobody";
      console.log(`${f.created_at.toISOString().slice(0, 16)}  @${f.by}: ${f.reason}`);
      console.log(`  ${f.area}, ${f.status}. Renter @${f.renter}, viewer ${viewer}. Visit ${f.visit}\n`);
    }
    if (!flags.length) console.log("Nobody has reported a problem.");
  } else if ((command === "ban" || command === "unban") && username) {
    const name = username.replace(/^@/, "");
    const changed = await sql`
      update users set banned_at = ${command === "ban" ? new Date() : null}
      where lower(username) = lower(${name}) returning username`;
    if (changed.length) console.log(`@${changed[0].username} is ${command === "ban" ? "banned" : "no longer banned"}.`);
    else {
      console.error(`Nobody here is called @${name}.`);
      process.exitCode = 1;
    }
  } else {
    console.error("Use: npm run moderate [ban <username> | unban <username>]");
    process.exitCode = 1;
  }
} finally {
  await sql.end();
}
