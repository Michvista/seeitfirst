import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { sql } from "./db";
import { AppError } from "./errors";
import { pi } from "./pi";
import { PiApiError } from "./pi/types";

export type User = { id: string; username: string; piUid: string; banned: boolean };

const SESSION_DAYS = 30;
const hash = (token: string) => createHash("sha256").update(token).digest();

/** Checks a Pi access token with Pi's servers, never with the browser, then starts a session. */
export async function signIn(accessToken: string): Promise<{ token: string; user: User }> {
  let me;
  try {
    me = await pi().platform.me(accessToken);
  } catch (error) {
    if (error instanceof PiApiError && error.status === 401) {
      throw new AppError(401, "Pi did not accept the sign-in. Try again.");
    }
    throw error;
  }
  const [row] = await sql<{ id: string; banned_at: Date | null }[]>`
    insert into users (pi_uid, username) values (${me.uid}, ${me.username})
    on conflict (pi_uid) do update set username = excluded.username
    returning id, banned_at`;
  const token = randomBytes(32).toString("base64url");
  await sql`
    insert into sessions (token_hash, user_id, expires_at)
    values (${hash(token)}, ${row.id}, now() + make_interval(days => ${SESSION_DAYS}))`;
  return {
    token,
    user: { id: row.id, username: me.username, piUid: me.uid, banned: row.banned_at !== null },
  };
}

// Pi Browser may show the app inside a frame, where cookies are unreliable, so the session
// travels in the Authorization header.
export async function currentUser(request: Request): Promise<User> {
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) throw new AppError(401, "Sign in with Pi first.");
  const [row] = await sql<{ id: string; username: string; pi_uid: string; banned_at: Date | null }[]>`
    select u.id, u.username, u.pi_uid, u.banned_at from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${hash(token)} and s.expires_at > now()`;
  if (!row) throw new AppError(401, "Your sign-in has ended. Sign in with Pi again.");
  return { id: row.id, username: row.username, piUid: row.pi_uid, banned: row.banned_at !== null };
}
