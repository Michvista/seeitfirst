import { beforeAll, describe, expect, it, vi } from "vitest";
import { SHARE_DAYS, readShareToken, shareToken } from "./share";

describe("report links", () => {
  beforeAll(() => vi.stubEnv("APP_SECRET", "a-test-secret-of-32-characters-or-more"));
  const now = Date.UTC(2026, 11, 31);

  it("open their own report for a week", () => {
    const token = shareToken("v1", now);
    expect(readShareToken(token, now)).toBe("v1");
    expect(readShareToken(token, now + (SHARE_DAYS * 24 + 1) * 3_600_000)).toBeNull();
  });

  it("can't be made longer or pointed at another visit", () => {
    const [id, expires, signed] = shareToken("v1", now).split(".");
    for (const wrong of [`v2.${expires}.${signed}`, `${id}.${Number(expires) + 9}.${signed}`, `${id}.${expires}`, `${id}.${expires}.`, "", `${id}.${expires}.${signed}.x`]) {
      expect(readShareToken(wrong, now)).toBeNull();
    }
  });
});
