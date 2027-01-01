import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { addressMark } from "./address";

beforeAll(() => vi.stubEnv("APP_SECRET", "a-test-secret-of-32-characters-or-more"));
afterAll(() => vi.unstubAllEnvs());

describe("the mark for an address", () => {
  it("matches one place typed in different ways", () => {
    const want = addressMark("14 Example Street, Akoka", "Akoka");
    for (const typed of ["No. 14, Example St", "14 EXAMPLE STREET AKOKA, LAGOS", "example street 14", "Number 14 Example str., off Akoka"]) {
      expect(addressMark(typed, "Akoka"), typed).toBe(want);
    }
  });
  it("keeps different flats, numbers and streets apart", () => {
    const marks = ["14 Example Street flat 3", "14 Example Street flat 4", "15 Example Street flat 3", "14b Example Street flat 3", "14 Sample Street flat 3"].map((a) => addressMark(a));
    expect(new Set(marks).size).toBe(marks.length);
  });
  it("makes no mark for an address too vague to match", () => {
    for (const vague of ["Behind the yellow church", "14", "Near 2"]) expect(addressMark(vague), vague).toBeNull();
  });
  it("does not hold the words", () => {
    expect(addressMark("14 Example Street")).not.toMatch(/example/i);
  });
});
