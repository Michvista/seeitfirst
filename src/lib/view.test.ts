import { describe, expect, it } from "vitest";
import { buildView, type VisitRow } from "./view";

const visit: VisitRow = {
  id: "v1",
  renter_id: "renter",
  viewer_id: "viewer",
  renter_name: "tolu",
  viewer_name: "chidi",
  area: "Akoka",
  address: "14 Example Close",
  visit_date: "2026-12-28",
  slot: "morning",
  questions: ["Water?", "Meter?"],
  price: "2.0000000",
  status: "accepted",
  arrived_at: null,
};

const view = (userId: string, overrides: Partial<VisitRow> = {}) =>
  buildView({
    visit: { ...visit, ...overrides },
    userId,
    checks: [],
    advertPhotoIds: ["p1", "p2"],
    photoIds: new Set(["p1", "p2"]),
    report: null,
    payments: [{ direction: "payout", status: "pending" }],
    photoUrl: (id) => `/photo/${id}`,
    now: new Date("2026-12-28T10:00:00Z"),
  });

describe("buildView", () => {
  it("gives each advert photo its own link, called with the id alone", () => {
    const calls: unknown[][] = [];
    buildView({
      visit,
      userId: "renter",
      checks: [],
      advertPhotoIds: ["p1", "p2"],
      photoIds: new Set(["p1", "p2"]),
      report: null,
      payments: [],
      photoUrl: (...args: unknown[]) => {
        calls.push(args);
        return "";
      },
      now: new Date(),
    });
    expect(calls).toEqual([["p1"], ["p2"]]);
  });

  it("shows a browsing viewer where and when, but not the address or advert", () => {
    const browsing = view("someone", { status: "paid", viewer_id: null, viewer_name: null });
    expect(browsing).toMatchObject({ role: "other", address: null, advertPhotos: [], payout: null });
    expect(browsing.actions).toEqual(["accept"]);
  });

  it("shows the viewer the address while they have the visit", () => {
    expect(view("viewer").address).toBe("14 Example Close");
    expect(view("viewer", { status: "closed" }).address).toBeNull();
  });

  it("tells only the renter about refunds", () => {
    expect(view("renter").refund).toBeNull();
    expect(view("viewer").payout).toBe("pending");
  });

  it("keeps the words of a report when its photos have been deleted", () => {
    const report = {
      same_as_advert: "yes" as const,
      answers: [{ text: "Dry tap", photoId: "gone" }, { text: "By the door", photoId: "kept" }],
      notes: { water: "", power: "", noise: "", road: "" },
      door_opened_by: "nobody" as const,
      left_early: false,
      created_at: new Date(),
    };
    const { report: seen } = buildView({
      visit: { ...visit, status: "closed" },
      userId: "renter",
      checks: [],
      advertPhotoIds: [],
      photoIds: new Set(["kept"]),
      report,
      payments: [],
      photoUrl: (id) => `/photo/${id}`,
      now: new Date(),
    });
    expect(seen?.answers.map((a) => [a.text, a.photo])).toEqual([["Dry tap", null], ["By the door", "/photo/kept"]]);
  });
});
