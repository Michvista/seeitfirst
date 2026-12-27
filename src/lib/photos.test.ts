import { describe, expect, it } from "vitest";
import { photoUrl, photoUrlIsValid, readJpeg } from "./photos";

const parts = (url: string) => {
  const u = new URL(url, "https://x");
  return [u.searchParams.get("e"), u.searchParams.get("s")] as const;
};

describe("photo links", () => {
  const id = "2b1f4c1e-8d0a-4f5e-9a51-0c6b7f2d9e10";
  const now = Date.parse("2026-12-28T10:00:00Z");

  it("work for their own photo until they expire", () => {
    const [e, s] = parts(photoUrl(id, now));
    expect(photoUrlIsValid(id, e, s, now)).toBe(true);
    expect(photoUrlIsValid(id, e, s, now + 61 * 60_000)).toBe(false);
  });

  it("do not open another photo", () => {
    const [e, s] = parts(photoUrl(id, now));
    expect(photoUrlIsValid("9b1f4c1e-8d0a-4f5e-9a51-0c6b7f2d9e10", e, s, now)).toBe(false);
    expect(photoUrlIsValid(id, String(Number(e) + 1800), s, now)).toBe(false);
  });

  it("stay the same within a half hour so photos are not downloaded again", () => {
    expect(photoUrl(id, now)).toBe(photoUrl(id, now + 10 * 60_000));
  });
});

describe("readJpeg", () => {
  it("accepts JPEG and refuses anything else", () => {
    expect(readJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toHaveLength(4);
    expect(() => readJpeg(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toThrow("not a photo");
    expect(() => readJpeg(new Uint8Array())).toThrow("empty");
  });
});
