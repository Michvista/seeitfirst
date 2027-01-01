import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { signIn, type User } from "./auth";
import { sql } from "./db";
import { usePiForTests } from "./pi";
import { PRACTICE_TOKEN, practicePaymentId, practicePlatform } from "./pi/practice";
import type { PaymentDTO, PiChain, PiPlatform } from "./pi/types";
import { approveFee, completeFee, catchUp, recoverFees, settle, unsettled } from "./payments";
import { addDays, lagosDate } from "./rules";
import {
  acceptVisit,
  addPhoto,
  answerCheck,
  arrive,
  askCheck,
  cancelVisit,
  createVisit,
  disputeVisit,
  expireStale,
  getVisit,
  listVisits,
  purgeAddressMarks,
  reportNoShow,
  shareReport,
  sharedReport,
  submitReport,
} from "./visits";

const REPORT = {
  sameAsAdvert: "yes" as const,
  answers: [],
  notes: { water: "", power: "", noise: "", road: "" },
  doorOpenedBy: "nobody" as const,
  leftEarly: false,
};
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

/** Pi's servers and chain, kept in memory, so the tests can see every payment and transfer. */
function fakePi() {
  const payments = new Map<string, PaymentDTO>();
  const sent: string[] = [];
  let failNextComplete = false;
  const platform: PiPlatform = {
    me: practicePlatform.me,
    async getPayment(id) {
      return payments.get(id) ?? practicePlatform.getPayment(id);
    },
    approve: practicePlatform.approve,
    async complete(id, txid) {
      if (failNextComplete) {
        failNextComplete = false;
        throw new Error("Pi timed out");
      }
      const payment = payments.get(id) ?? (await practicePlatform.getPayment(id));
      const done = { ...payment, status: { ...payment.status, developer_completed: true } };
      payments.set(id, { ...done, transaction: { txid, verified: true, _link: "" } });
      return done;
    },
    async createAppPayment(args) {
      const payment = await practicePlatform.createAppPayment(args);
      payments.set(payment.identifier, payment);
      return payment;
    },
  };
  const chain: PiChain = {
    findSent: async (p) => (sent.includes(p.identifier) ? `tx-${p.identifier.slice(-8)}` : null),
    async send(p) {
      sent.push(p.identifier);
      return `tx-${p.identifier.slice(-8)}`;
    },
  };
  /** The renter signed in Pi Browser, but our server never heard about it. */
  const signedOnly = async (id: string) => {
    const payment = await practicePlatform.getPayment(id);
    payments.set(id, { ...payment, transaction: { txid: "renter-tx", verified: true, _link: "" } });
  };
  return { platform, chain, sent, signedOnly, failCompleteOnce: () => (failNextComplete = true) };
}

const feeId = (user: User, visitId: string, amount = 2) =>
  practicePaymentId({
    amount,
    memo: "See It First visit",
    metadata: { visitId },
    user_uid: user.piUid,
    direction: "user_to_app",
  });

const newVisit = (renter: User) =>
  createVisit(renter, {
    area: "Akoka, near the second gate",
    address: "12 Example Street, flat 3",
    date: lagosDate(),
    slot: "morning",
    questions: ["Does water run in the kitchen?", "Is there a prepaid meter?"],
  });

async function paidVisit(renter: User) {
  const id = await newVisit(renter);
  await approveFee(renter, feeId(renter, id));
  await completeFee(renter, feeId(renter, id), "renter-tx");
  return id;
}

describe.skipIf(!process.env.TEST_DATABASE_URL)("a visit from booking to payout", () => {
  let pi: ReturnType<typeof fakePi>;
  let renter: User, viewer: User, other: User;

  beforeAll(async () => {
    await sql.unsafe("drop schema public cascade; create schema public;");
    await sql.unsafe(await readFile("db/schema.sql", "utf8"));
  });

  beforeEach(async () => {
    await sql`truncate users, visits, payments cascade`;
    pi = fakePi();
    usePiForTests(pi.platform, pi.chain);
    renter = (await signIn(`${PRACTICE_TOKEN}tolu`)).user;
    viewer = (await signIn(`${PRACTICE_TOKEN}chidi`)).user;
    other = (await signIn(`${PRACTICE_TOKEN}amaka`)).user;
  });

  afterAll(() => sql.end());

  it("runs the whole visit and pays the viewer once", async () => {
    const id = await paidVisit(renter);
    expect((await getVisit(renter, id)).status).toBe("paid");

    const browsing = await getVisit(viewer, id);
    expect(browsing.address).toBeNull();
    expect((await listVisits(viewer)).open.map((v) => v.id)).toEqual([id]);
    expect((await listVisits(renter)).open).toEqual([]);

    // Two viewers press at the same moment. One gets it.
    const results = await Promise.allSettled([acceptVisit(viewer, id), acceptVisit(other, id)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const winner = results[0].status === "fulfilled" ? viewer : other;
    expect((await getVisit(winner, id)).address).toBe("12 Example Street, flat 3");

    await arrive(winner, id);
    await askCheck(renter, id, undefined);
    await expect(askCheck(renter, id, undefined)).rejects.toThrow("already sent");
    const [check] = (await getVisit(winner, id)).checks;
    expect(check.code).toMatch(/^[1-9]{2}$/);
    await answerCheck(winner, id, check.id, JPEG);
    await expect(answerCheck(winner, id, check.id, JPEG)).rejects.toThrow("already answered");

    const photoId = await addPhoto(winner, id, "answer", JPEG);
    await submitReport(winner, id, {
      sameAsAdvert: "not_sure",
      answers: [
        { text: "Yes, cold water only", photoId },
        { text: "Yes, on the wall by the door", photoId: null },
      ],
      notes: { water: "Good pressure", power: "", noise: "Generator next door", road: "" },
      doorOpenedBy: "caretaker",
      leftEarly: false,
    });

    const [paymentId] = await unsettled(id);
    expect(await Promise.all([settle(paymentId), settle(paymentId)])).toContain("busy");
    const done = await getVisit(renter, id);
    expect(done.status).toBe("closed");
    expect(done.payout).toBe("completed");
    expect(done.address).toBeNull();
    expect(done.report?.answers[0]).toMatchObject({ question: "Does water run in the kitchen?" });
    expect(done.report?.answers[0].photo).toMatch(/^\/api\/photos\//);
    expect(pi.sent).toHaveLength(1);
  });

  it("refuses a fee for the wrong amount, from someone else, or twice", async () => {
    const id = await newVisit(renter);
    await expect(approveFee(renter, feeId(renter, id, 0.5))).rejects.toThrow("amount");
    await expect(approveFee(other, feeId(other, id))).rejects.toThrow("not yours");
    await approveFee(renter, feeId(renter, id));
    await completeFee(renter, feeId(renter, id), "renter-tx");
    await expect(approveFee(renter, feeId(renter, id))).rejects.toThrow("already paid");
  });

  it("does not pay twice when Pi fails after the Pi was sent", async () => {
    const id = await paidVisit(renter);
    await acceptVisit(viewer, id);
    await arrive(viewer, id);
    await submitReport(viewer, id, {
      sameAsAdvert: "yes",
      answers: [],
      notes: { water: "", power: "", noise: "", road: "" },
      doorOpenedBy: "nobody",
      leftEarly: true,
    });
    const [paymentId] = await unsettled(id);
    pi.failCompleteOnce();
    expect(await settle(paymentId)).toBe("failed");
    expect((await getVisit(viewer, id)).payout).toBe("failed");

    await sql`update payments set updated_at = now() - interval '2 minutes'`;
    expect(await unsettled(id)).toEqual([paymentId]);
    expect(await settle(paymentId)).toBe("completed");
    expect(pi.sent).toHaveLength(1);
    expect((await getVisit(viewer, id)).status).toBe("closed");
  });

  it("refunds a paid visit the renter cancels before anyone takes it", async () => {
    const id = await paidVisit(renter);
    await cancelVisit(renter, id);
    for (const p of await unsettled(id)) await settle(p);
    const view = await getVisit(renter, id);
    expect(view).toMatchObject({ status: "cancelled", refund: "completed", address: null });
    await expect(acceptVisit(viewer, id)).rejects.toThrow();
  });

  it("refunds the renter when the viewer does not come", async () => {
    const id = await paidVisit(renter);
    await acceptVisit(viewer, id);
    await sql`update visits set visit_date = visit_date + 1`;
    await expect(reportNoShow(renter, id)).rejects.toThrow("not passed");
    await sql`update visits set visit_date = visit_date - 2`;
    await expect(reportNoShow(viewer, id)).rejects.toThrow("Only the person");
    await reportNoShow(renter, id);
    await catchUp(id);
    expect(await getVisit(renter, id)).toMatchObject({ status: "cancelled", refund: "completed", address: null });
    expect((await getVisit(viewer, id)).payout).toBeNull();
    expect(pi.sent).toHaveLength(1);
  });

  it("shares a report by link, without the address or names, until it is disputed", async () => {
    const id = await paidVisit(renter);
    await acceptVisit(viewer, id);
    await expect(shareReport(renter, id)).rejects.toThrow("moved on");
    await arrive(viewer, id);
    await submitReport(viewer, id, REPORT);
    await expect(shareReport(viewer, id)).rejects.toThrow("Only the person");
    const token = await shareReport(renter, id);
    const shared = await sharedReport(token);
    expect(shared).toMatchObject({ viewer: null, report: { sameAsAdvert: REPORT.sameAsAdvert } });
    expect(Object.keys(shared!).sort()).toEqual(["area", "checks", "date", "report", "slot", "viewer"]);
    expect(await sharedReport(token.replace(id, id.replace(/^./, (c) => (c === "a" ? "b" : "a"))))).toBeNull();
    expect(await sharedReport("nonsense")).toBeNull();
    await disputeVisit(renter, id, "Wrong flat");
    expect(await sharedReport(token)).toBeNull();
  });

  it("cleans up visits that never happened, and refunds only the paid ones", async () => {
    const unpaid = await newVisit(renter);
    const untaken = await paidVisit(renter);
    const noShow = await paidVisit(renter);
    await acceptVisit(viewer, noShow);
    const noReport = await paidVisit(renter);
    await acceptVisit(viewer, noReport);
    await arrive(viewer, noReport);
    expect(await expireStale()).toBe(0);

    // The next morning the viewer at the flat still has time to send a report.
    await sql`update visits set visit_date = ${addDays(lagosDate(), -1)}`;
    expect(await expireStale()).toBe(3);
    expect((await getVisit(viewer, noReport)).status).toBe("at_flat");

    await sql`update visits set visit_date = ${addDays(lagosDate(), -2)}`;
    expect(await expireStale()).toBe(1);
    expect(await expireStale()).toBe(0);
    for (const p of await unsettled()) await settle(p);
    for (const id of [untaken, noShow, noReport]) {
      expect(await getVisit(renter, id)).toMatchObject({ status: "cancelled", refund: "completed", address: null });
    }
    expect(await getVisit(renter, unpaid)).toMatchObject({ status: "cancelled", refund: null, address: null });
    expect(pi.sent).toHaveLength(3);
  });

  it("finds a fee the renter signed when the app closed before we heard", async () => {
    const id = await newVisit(renter);
    await approveFee(renter, feeId(renter, id));
    await pi.signedOnly(feeId(renter, id));
    await sql`update payments set updated_at = now() - interval '2 minutes'`;
    await recoverFees();
    expect((await getVisit(renter, id)).status).toBe("paid");
  });

  it("does not open a visit for a payment the renter never signed", async () => {
    const id = await newVisit(renter);
    await approveFee(renter, feeId(renter, id));
    await sql`update payments set updated_at = now() - interval '2 minutes'`;
    await recoverFees();
    expect((await getVisit(renter, id)).status).toBe("posted");
  });

  it("refunds once when the visit was cancelled while the renter was signing", async () => {
    const id = await newVisit(renter);
    await approveFee(renter, feeId(renter, id));
    await cancelVisit(renter, id);
    await completeFee(renter, feeId(renter, id), "renter-tx");
    await completeFee(renter, feeId(renter, id), "renter-tx");
    await catchUp(id);
    expect(await getVisit(renter, id)).toMatchObject({ status: "cancelled", refund: "completed" });
    expect(pi.sent).toHaveLength(1);
  });

  it("keeps a visit private from people not on it once it is taken", async () => {
    const id = await paidVisit(renter);
    await acceptVisit(viewer, id);
    await expect(getVisit(other, id)).rejects.toThrow("could not find");
    await expect(askCheck(renter, id, undefined)).rejects.toThrow("at the flat");
    await expect(addPhoto(other, id, "answer", JPEG)).rejects.toThrow("cannot add");
  });

  it("tells a renter how many others booked the same address, however it was typed", async () => {
    const first = await createVisit(other, { area: "Yaba", address: "No. 12 Example St, Flat 3", date: lagosDate(), slot: "afternoon", questions: ["Is there water?"] });
    expect((await getVisit(other, first)).sameAddress).toBeNull();
    const mine = await paidVisit(renter);
    expect((await getVisit(renter, mine)).sameAddress).toBeNull();
    await sql`update visits set status = 'paid', paid_at = now() where id = ${first}`;
    expect((await getVisit(renter, mine)).sameAddress).toEqual({ renters: 1, not_as_advertised: 0, as_advertised: 0 });
    await acceptVisit(viewer, first);
    await arrive(viewer, first);
    await submitReport(viewer, first, { ...REPORT, sameAsAdvert: "no" });
    expect((await getVisit(renter, mine)).sameAddress).toMatchObject({ renters: 1, not_as_advertised: 1 });
    expect((await getVisit(viewer, mine)).sameAddress).toBeNull();
    // Nobody can look an address up for free: an unpaid visit is told nothing.
    expect((await getVisit(renter, await newVisit(renter))).sameAddress).toBeNull();
    // Once the viewer is paid the address is gone, and the mark still matches. After 75 days that goes too.
    for (const payout of await unsettled()) await settle(payout);
    expect((await sql`select address from visits where id = ${first}`)[0].address).toBeNull();
    await sql`update visits set created_at = now() - interval '80 days' where id = ${first}`;
    expect(await purgeAddressMarks()).toBe(1);
    expect((await getVisit(renter, mine)).sameAddress).toBeNull();
  });

});
