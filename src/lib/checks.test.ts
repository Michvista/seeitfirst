import { describe, expect, it } from "vitest";
import { CHECK_PROMPTS, isLate, newCheck, newCode } from "./checks";

const sequence = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

describe("newCode", () => {
  it("never repeats a number already used in the visit", () => {
    const used: string[] = [];
    for (let i = 0; i < 40; i++) used.push(newCode(used));
    expect(new Set(used).size).toBe(40);
  });

  it("avoids zeros and doubled digits, which are easy to fake or misread", () => {
    for (let i = 0; i < 200; i++) expect(newCode([])).toMatch(/^[1-9][1-9]$/);
    for (let i = 0; i < 200; i++) expect(newCode([])).not.toMatch(/^(\d)\1$/);
  });
});

describe("newCheck", () => {
  const now = new Date("2026-12-28T10:00:00Z");

  it("gives three minutes", () => {
    expect(newCheck([], undefined, now).dueAt.toISOString()).toBe("2026-12-28T10:03:00.000Z");
  });

  it("uses the renter's own request when there is one", () => {
    expect(newCheck([], "  Show the wardrobe inside ", now).instruction).toBe("Show the wardrobe inside");
  });

  it("does not ask for the same thing twice", () => {
    const asked = CHECK_PROMPTS.slice(1).map((instruction) => ({ instruction, code: "47" }));
    expect(newCheck(asked, undefined, now, sequence(0.9)).instruction).toBe(CHECK_PROMPTS[0]);
  });
});

describe("isLate", () => {
  const due = new Date("2026-12-28T10:03:00Z");
  it("marks an answer after the deadline as late", () => {
    expect(isLate(due, new Date("2026-12-28T10:02:59Z"), new Date())).toBe(false);
    expect(isLate(due, new Date("2026-12-28T10:03:01Z"), new Date())).toBe(true);
  });
});
