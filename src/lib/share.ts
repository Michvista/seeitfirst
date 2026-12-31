import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { config } from "./config";

export const SHARE_DAYS = 7;
const DAY = 24 * 60 * 60;

const sign = (id: string, expires: number) =>
  createHmac("sha256", config().APP_SECRET).update(`share.${id}.${expires}`).digest("base64url");

/** A link anyone can open, to one report, for a week. There is no list of them, so one can't be taken back. */
export function shareToken(id: string, now = Date.now()): string {
  const expires = Math.floor(now / 1000) + SHARE_DAYS * DAY;
  return `${id}.${expires}.${sign(id, expires)}`;
}

/** The visit a link is for, or null when the link is old, cut short or made up. */
export function readShareToken(token: string, now = Date.now()): string | null {
  const [id, e, given, ...more] = token.split(".");
  const expires = Number(e);
  if (!given || more.length || !Number.isInteger(expires) || expires * 1000 < now) return null;
  const [a, b] = [Buffer.from(sign(id, expires)), Buffer.from(given)];
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}
