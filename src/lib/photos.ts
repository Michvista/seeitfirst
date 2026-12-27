import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { config } from "./config";
import { AppError } from "./errors";

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const WINDOW = 30 * 60;

const sign = (id: string, expires: number) =>
  createHmac("sha256", config().APP_SECRET).update(`${id}.${expires}`).digest("base64url");

/**
 * Photos are private, and an <img> cannot send the session header, so each one gets a link
 * that works for 30 to 60 minutes. The link stays the same within a half hour, so a page that
 * refreshes every few seconds does not download the photo again.
 */
export function photoUrl(id: string, now = Date.now()): string {
  const expires = (Math.floor(now / 1000 / WINDOW) + 2) * WINDOW;
  return `/api/photos/${id}?e=${expires}&s=${sign(id, expires)}`;
}

export function photoUrlIsValid(id: string, e: string | null, s: string | null, now = Date.now()) {
  const expires = Number(e);
  if (!s || !Number.isInteger(expires) || expires * 1000 < now) return false;
  const expected = Buffer.from(sign(id, expires));
  const given = Buffer.from(s);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** The app re-encodes every photo as a JPEG in the browser, which also drops location data. */
export function readJpeg(bytes: Uint8Array): Buffer {
  if (bytes.length === 0) throw new AppError(400, "The photo was empty. Take it again.");
  if (bytes.length > MAX_PHOTO_BYTES) throw new AppError(413, "The photo is too large.");
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    throw new AppError(415, "That is not a photo we can use.");
  }
  return Buffer.from(bytes);
}
