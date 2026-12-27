import { describe, expect, it } from "vitest";
import { allowedActions, addDays, canSeeAddress, lagosDate, STATUSES, TRANSITIONS } from "./rules";

const base = { checksAsked: 0, checkOpen: false, checkUnanswered: false };

describe("allowedActions", () => {
  it("lets the renter pay or cancel a new visit, and nobody else", () => {
    expect(allowedActions({ ...base, status: "posted", role: "renter" })).toEqual(["pay", "cancel"]);
    expect(allowedActions({ ...base, status: "posted", role: "other" })).toEqual([]);
  });

  it("lets anyone but the renter take a paid visit", () => {
    expect(allowedActions({ ...base, status: "paid", role: "other" })).toEqual(["accept"]);
    expect(allowedActions({ ...base, status: "paid", role: "renter" })).toEqual(["cancel", "flag"]);
  });

  it("lets the renter ask for one check at a time, five at most", () => {
    const atFlat = { ...base, status: "at_flat" as const, role: "renter" as const };
    expect(allowedActions(atFlat)).toContain("ask_check");
    expect(allowedActions({ ...atFlat, checkOpen: true })).not.toContain("ask_check");
    expect(allowedActions({ ...atFlat, checksAsked: 5 })).not.toContain("ask_check");
  });

  it("lets the viewer answer a check even after the three minutes", () => {
    const viewer = { ...base, status: "at_flat" as const, role: "viewer" as const };
    expect(allowedActions({ ...viewer, checkUnanswered: true })).toContain("answer_check");
    expect(allowedActions(viewer)).toEqual(["report", "flag"]);
  });

  it("lets the renter dispute a report but never cancel after the viewer took it", () => {
    for (const status of ["accepted", "at_flat", "report_ready", "closed"] as const) {
      expect(allowedActions({ ...base, status, role: "renter" })).not.toContain("cancel");
    }
    expect(allowedActions({ ...base, status: "report_ready", role: "renter" })).toContain("dispute");
  });

  it("only moves between real statuses", () => {
    for (const rule of Object.values(TRANSITIONS)) {
      expect(STATUSES).toContain(rule.to);
      for (const from of rule.from) expect(STATUSES).toContain(from);
    }
  });
});

describe("canSeeAddress", () => {
  it("shows the address to the viewer only while they have the visit", () => {
    expect(canSeeAddress("viewer", "accepted")).toBe(true);
    expect(canSeeAddress("viewer", "at_flat")).toBe(true);
    expect(canSeeAddress("viewer", "report_ready")).toBe(false);
    expect(canSeeAddress("other", "paid")).toBe(false);
    expect(canSeeAddress("renter", "paid")).toBe(true);
  });
});

describe("dates", () => {
  it("uses Lagos time, which is an hour ahead of UTC", () => {
    expect(lagosDate(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
    expect(lagosDate(new Date("2026-12-31T22:30:00Z"))).toBe("2026-12-31");
  });

  it("adds days across a month end", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
});
