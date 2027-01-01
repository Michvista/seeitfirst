import "server-only";
import { createHmac } from "node:crypto";
import { config } from "./config";

/** Words people write in different ways, or leave out, for the same place. */
const SAME: Record<string, string> = {
  st: "street", str: "street", rd: "road", ave: "avenue", cl: "close", cres: "crescent", crescents: "crescent",
  apt: "flat", apartment: "flat", flt: "flat", blk: "block", hse: "house", bldg: "building", opp: "opposite",
};
const EXTRA = new Set(["no", "number", "off", "the", "at", "by", "near", "opposite", "in", "of", "and", "house", "building", "lagos", "nigeria", "state"]);

/** "No. 14 Example St, Akoka" and "14, example street akoka" are the same place. */
export function addressWords(address: string, area = ""): string {
  const split = (text: string) =>
    text.toLowerCase().normalize("NFKD").replace(/['’\u0300-\u036f]/g, "").replace(/(\d)\s+([a-z])\b/g, "$1$2")
      .split(/[^a-z0-9]+/).filter(Boolean).map((word) => SAME[word] ?? word);
  // The area is often written in both boxes, or in only one.
  const around = new Set(split(area));
  return [...new Set(split(address))].filter((word) => !EXTRA.has(word) && !around.has(word)).sort().join(" ");
}

/**
 * A scrambled mark for an address, so two visits can be matched after the address itself is deleted.
 * Without our secret nobody can turn a list of addresses into marks. Null when it is too vague to match on.
 */
export function addressMark(address: string, area = ""): string | null {
  const words = addressWords(address, area);
  if (!/\d/.test(words) || !/[a-z]{3}/.test(words)) return null;
  return createHmac("sha256", config().APP_SECRET).update(`address.${words}`).digest("base64url");
}
