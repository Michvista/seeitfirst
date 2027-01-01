import "server-only";
import { addressMark } from "./address";
import type { User } from "./auth";
import { newCheck, isLate } from "./checks";
import { config } from "./config";
import { sql } from "./db";
import { AppError, notFound } from "./errors";
import type { NewVisitInput, ReportInput } from "./input";
import { queueAppPayment } from "./payments";
import { photoUrl, readJpeg } from "./photos";
import { readShareToken, shareToken } from "./share";
import {
  MAX_ADVERT_PHOTOS,
  MAX_CHECKS,
  TRANSITIONS,
  addDays,
  isDaylight,
  lagosDate,
  slotIsOver,
  type Move,
  type Status,
} from "./rules";
import {
  buildView,
  roleOf,
  type CheckRow,
  type PaymentState,
  type SameAddress,
  type ReportRow,
  type VisitRow,
  type VisitSummary,
  type VisitView,
} from "./view";

/** A report that is being looked into may be wrong, so it stops being shown to others. */
const SHAREABLE: Status[] = ["report_ready", "closed"];
const BOOKING_DAYS = 14;
const MAX_ANSWER_PHOTOS = 10;
/** How far back we look for other visits to one address. */
const ADDRESS_DAYS = 60;

const visitColumns = () => sql`
  v.id, v.renter_id, v.viewer_id, r.username as renter_name, w.username as viewer_name, v.area,
  v.address, to_char(v.visit_date, 'YYYY-MM-DD') as visit_date, v.slot, v.questions, v.price,
  v.status, v.arrived_at`;

async function loadVisit(id: string): Promise<VisitRow> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound();
  const [visit] = await sql<VisitRow[]>`
    select ${visitColumns()} from visits v
    join users r on r.id = v.renter_id left join users w on w.id = v.viewer_id
    where v.id = ${id}`;
  if (!visit) throw notFound();
  return visit;
}

const wrongState = (status: Status) =>
  new AppError(
    409,
    status === "cancelled"
      ? "This visit was cancelled."
      : "This visit has moved on since you opened it. Refresh to see where it is now.",
  );

/**
 * Moves a visit along one step of the rules in TRANSITIONS. The status check sits in the
 * update itself, so two people pressing at once cannot both win.
 */
async function move(user: User, id: string, name: Move, set = sql``): Promise<VisitRow> {
  const visit = await loadVisit(id);
  const rule = TRANSITIONS[name];
  const role = roleOf(visit, user.id);
  if (role !== rule.by) throw new AppError(403, "Only the person who booked or took this visit can do that.");
  const [moved] = await sql<{ id: string }[]>`
    update visits set status = ${rule.to} ${set}
    where id = ${id} and status in ${sql(rule.from)}
    returning id`;
  if (!moved) throw wrongState(visit.status);
  return { ...visit, status: rule.to };
}

/** Practice visits are pretend, so they can be tried at any hour. */
const anyHour = () => config().PI_MODE === "practice";

export async function createVisit(user: User, input: NewVisitInput, now = new Date()): Promise<string> {
  const today = lagosDate(now);
  if (input.date < today || input.date > addDays(today, BOOKING_DAYS)) {
    throw new AppError(400, `Pick a day in the next ${BOOKING_DAYS} days.`);
  }
  if (!anyHour() && slotIsOver(input.date, input.slot, now)) {
    throw new AppError(400, "That time has already passed today. Pick a later time or another day.");
  }
  const [visit] = await sql<{ id: string }[]>`
    insert into visits (renter_id, area, address, address_mark, visit_date, slot, questions, price)
    values (${user.id}, ${input.area}, ${input.address}, ${addressMark(input.address, input.area)}, ${input.date}, ${input.slot},
      ${sql.json(input.questions)}, ${config().VISIT_PRICE})
    returning id`;
  return visit.id;
}

/**
 * Other renters who paid for a visit to this address, and what their viewers reported. Only the person who
 * paid for this visit is told, and only how many, so nobody can use it to look an address up or find a renter.
 */
async function sameAddress(visit: VisitRow): Promise<SameAddress | null> {
  const [found] = await sql<SameAddress[]>`
    select count(distinct o.renter_id)::int as renters,
      count(distinct o.id) filter (where rep.same_as_advert = 'no')::int as not_as_advertised,
      count(distinct o.id) filter (where rep.same_as_advert = 'yes')::int as as_advertised
    from visits v join visits o on o.address_mark = v.address_mark and o.renter_id <> v.renter_id
    left join reports rep on rep.visit_id = o.id and o.status in ('report_ready', 'closed')
    where v.id = ${visit.id} and o.paid_at > now() - make_interval(days => ${ADDRESS_DAYS})`;
  return found?.renters ? found : null;
}

export async function getVisit(user: Pick<User, "id">, id: string): Promise<VisitView> {
  const visit = await loadVisit(id);
  const role = roleOf(visit, user.id);
  if (role === "other" && visit.status !== "paid") throw notFound();
  const [checks, photos, [report], payments] = await Promise.all([
    sql<CheckRow[]>`select * from checks where visit_id = ${id} order by issued_at`,
    sql<{ id: string; kind: string }[]>`
      select id, kind from photos where visit_id = ${id} order by created_at`,
    sql<ReportRow[]>`select * from reports where visit_id = ${id}`,
    sql<{ direction: string; status: PaymentState }[]>`
      select direction, status from payments where visit_id = ${id}`,
  ]);
  const seesOthers = role === "renter" && !["posted", "cancelled"].includes(visit.status);
  return buildView({
    visit,
    userId: user.id,
    sameAddress: seesOthers ? await sameAddress(visit) : null,
    checks,
    advertPhotoIds: photos.filter((p) => p.kind === "advert").map((p) => p.id),
    photoIds: new Set(photos.map((p) => p.id)),
    report: report ?? null,
    payments,
    photoUrl,
    now: new Date(),
  });
}

/** Only the renter can share a report, because it is their visit. */
export async function shareReport(user: User, id: string): Promise<string> {
  const visit = await loadVisit(id);
  if (roleOf(visit, user.id) !== "renter") throw new AppError(403, "Only the person who booked this visit can share it.");
  if (!SHAREABLE.includes(visit.status)) throw wrongState(visit.status);
  return shareToken(id);
}

/** What a link shows: where, when and the report. Never the address or anyone's username. */
export async function sharedReport(token: string) {
  const id = readShareToken(token);
  if (!id) return null;
  const visit = await loadVisit(id).catch(() => null);
  if (!visit || !SHAREABLE.includes(visit.status)) return null;
  const { area, date, slot, report, checks } = await getVisit({ id: visit.renter_id }, id);
  return report && { area, date, slot, report, checks, viewer: null };
}

export async function listVisits(user: User): Promise<{ mine: VisitSummary[]; open: VisitSummary[] }> {
  const summary = sql`
    v.id, v.renter_id, v.viewer_id, v.area, to_char(v.visit_date, 'YYYY-MM-DD') as visit_date,
    v.slot, v.price, v.status, jsonb_array_length(v.questions) as question_count`;
  type Row = Omit<VisitRow, "renter_name" | "viewer_name" | "address" | "questions" | "arrived_at"> & {
    question_count: number;
  };
  const [mine, open] = await Promise.all([
    sql<Row[]>`
      select ${summary} from visits v
      where v.renter_id = ${user.id} or v.viewer_id = ${user.id}
      order by v.visit_date desc, v.created_at desc limit 50`,
    sql<Row[]>`
      select ${summary} from visits v
      where v.status = 'paid' and v.renter_id <> ${user.id} and v.visit_date >= ${lagosDate()}
      order by v.visit_date, v.slot limit 50`,
  ]);
  const toSummary = (v: Row): VisitSummary => ({
    id: v.id,
    role: roleOf(v, user.id),
    status: v.status,
    area: v.area,
    date: v.visit_date,
    slot: v.slot,
    price: Number(v.price),
    questionCount: v.question_count,
  });
  return { mine: mine.map(toSummary), open: open.map(toSummary) };
}

export async function acceptVisit(user: User, id: string) {
  if (user.banned) throw new AppError(403, "You can no longer take visits.");
  const visit = await loadVisit(id);
  if (visit.renter_id === user.id) throw new AppError(403, "You booked this visit, so someone else must take it.");
  if (visit.visit_date < lagosDate()) throw new AppError(409, "This visit's day has passed.");
  const [moved] = await sql<{ id: string }[]>`
    update visits set status = 'accepted', viewer_id = ${user.id}, accepted_at = now()
    where id = ${id} and status = 'paid' and renter_id <> ${user.id}
    returning id`;
  if (!moved) throw new AppError(409, "Someone else took this visit first.");
}

export async function releaseVisit(user: User, id: string) {
  await move(user, id, "release", sql`, viewer_id = null, accepted_at = null`);
}

export async function arrive(user: User, id: string) {
  const visit = await loadVisit(id);
  if (visit.visit_date !== lagosDate()) {
    throw new AppError(409, `This visit is booked for ${visit.visit_date}. Check in on that day.`);
  }
  if (!anyHour() && !isDaylight()) {
    throw new AppError(409, "Visits happen in daylight only. Check in between 7am and 6pm.");
  }
  await move(user, id, "arrive", sql`, arrived_at = now()`);
}

export async function cancelVisit(user: User, id: string) {
  const visit = await move(user, id, "cancel", sql`, ended_at = now(), address = null`);
  // Ask the payment, not the visit we loaded: the fee may have landed a moment before this.
  const [fee] = await sql`
    select id from payments where visit_id = ${id} and direction = 'visit_fee' and status = 'completed'`;
  if (fee) await queueAppPayment(id, visit.renter_id, "refund", visit.price);
}

/** The viewer never came. The renter gets their Pi back without waiting for the daily job. */
export async function reportNoShow(user: User, id: string) {
  const before = await loadVisit(id);
  if (!slotIsOver(before.visit_date, before.slot)) {
    throw new AppError(409, "The time booked has not passed yet.");
  }
  const visit = await move(user, id, "no_show", sql`, ended_at = now(), address = null`);
  await queueAppPayment(id, visit.renter_id, "refund", visit.price);
}

export async function askCheck(user: User, id: string, request: string | undefined) {
  const visit = await loadVisit(id);
  if (roleOf(visit, user.id) !== "renter") throw new AppError(403, "Only the renter can ask for checks.");
  if (visit.status !== "at_flat") throw new AppError(409, "Checks can be asked once the viewer is at the flat.");
  const now = new Date();
  await sql.begin(async (tx) => {
    // Lock the visit so two quick taps cannot open two checks.
    await tx`select id from visits where id = ${id} for update`;
    const asked = await tx<CheckRow[]>`select * from checks where visit_id = ${id}`;
    if (asked.length >= MAX_CHECKS) throw new AppError(409, `You can ask for ${MAX_CHECKS} checks at most.`);
    if (asked.some((c) => !c.answered_at && !isLate(c.due_at, null, now))) {
      throw new AppError(409, "Wait for the viewer to answer the check you already sent.");
    }
    const check = newCheck(asked, request, now);
    await tx`
      insert into checks (visit_id, instruction, code, issued_at, due_at)
      values (${id}, ${check.instruction}, ${check.code}, ${now}, ${check.dueAt})`;
  });
}

/** Saves a photo for the advert (renter, before paying) or for the report (viewer, at the flat). */
export async function addPhoto(
  user: User,
  id: string,
  kind: "advert" | "answer",
  bytes: Uint8Array,
): Promise<string> {
  const visit = await loadVisit(id);
  const role = roleOf(visit, user.id);
  const [limit, allowed] =
    kind === "advert"
      ? [MAX_ADVERT_PHOTOS, role === "renter" && visit.status === "posted"]
      : [MAX_ANSWER_PHOTOS, role === "viewer" && visit.status === "at_flat"];
  if (!allowed) throw new AppError(403, "You cannot add a photo to this visit now.");
  const data = readJpeg(bytes);
  const [{ count }] = await sql<{ count: number }[]>`
    select count(*)::int as count from photos where visit_id = ${id} and kind = ${kind}`;
  if (count >= limit) throw new AppError(409, `This visit already has ${limit} photos of that kind.`);
  const [photo] = await sql<{ id: string }[]>`
    insert into photos (visit_id, kind, data) values (${id}, ${kind}, ${data}) returning id`;
  return photo.id;
}

export async function answerCheck(user: User, id: string, checkId: string, bytes: Uint8Array) {
  const visit = await loadVisit(id);
  if (roleOf(visit, user.id) !== "viewer" || visit.status !== "at_flat") {
    throw new AppError(403, "Only the viewer at the flat can answer checks.");
  }
  const data = readJpeg(bytes);
  await sql.begin(async (tx) => {
    const [check] = await tx<{ id: string }[]>`
      select id from checks where id = ${checkId} and visit_id = ${id} and answered_at is null
      for update`;
    if (!check) throw new AppError(409, "This check was already answered.");
    const [photo] = await tx<{ id: string }[]>`
      insert into photos (visit_id, kind, data) values (${id}, 'check', ${data}) returning id`;
    await tx`update checks set answered_at = now(), photo_id = ${photo.id} where id = ${checkId}`;
  });
}

export async function submitReport(user: User, id: string, report: ReportInput): Promise<void> {
  const visit = await loadVisit(id);
  if (report.answers.length > visit.questions.length) throw new AppError(400, "There are more answers than questions.");
  const photoIds = report.answers.flatMap((a) => (a.photoId ? [a.photoId] : []));
  if (photoIds.length) {
    const found = await sql`
      select id from photos where visit_id = ${id} and kind = 'answer' and id in ${sql(photoIds)}`;
    if (found.length !== new Set(photoIds).size) throw new AppError(400, "A photo in the report is not from this visit.");
  }
  await sql.begin(async (tx) => {
    const [moved] = await tx<{ id: string }[]>`
      update visits set status = 'report_ready', reported_at = now()
      where id = ${id} and status = 'at_flat' and viewer_id = ${user.id}
      returning id`;
    if (!moved) throw wrongState(visit.status);
    await tx`
      insert into reports (visit_id, same_as_advert, answers, notes, door_opened_by, left_early)
      values (${id}, ${report.sameAsAdvert}, ${sql.json(report.answers)}, ${sql.json(report.notes)},
        ${report.doorOpenedBy}, ${report.leftEarly})`;
  });
  // The viewer is paid for going, whatever they found, and even if they left early.
  await queueAppPayment(id, user.id, "payout", visit.price);
}

export async function disputeVisit(user: User, id: string, reason: string) {
  await move(user, id, "dispute");
  await sql`insert into flags (visit_id, user_id, reason) values (${id}, ${user.id}, ${`Dispute: ${reason}`})`;
}

export async function flagVisit(user: User, id: string, reason: string) {
  const visit = await loadVisit(id);
  if (roleOf(visit, user.id) === "other") throw notFound();
  await sql`insert into flags (visit_id, user_id, reason) values (${id}, ${user.id}, ${reason})`;
}

/**
 * Visits that never happened are cancelled, and refunded if they were paid for: nobody took it,
 * the viewer did not come, or they checked in but sent no report by the end of the next day.
 */
export async function expireStale(): Promise<number> {
  const today = lagosDate();
  return sql.begin(async (tx) => {
    const unpaid = await tx`
      update visits set status = 'cancelled', ended_at = now(), address = null
      where status = 'posted' and visit_date < ${today}`;
    // The refund is queued in the same transaction, so a crash cannot leave one without the other.
    const refunded = await tx`
      with expired as (
        update visits set status = 'cancelled', ended_at = now(), address = null
        where (status in ('paid', 'accepted') and visit_date < ${today})
          or (status = 'at_flat' and visit_date < ${addDays(today, -1)})
        returning id, renter_id, price
      )
      insert into payments (visit_id, user_id, direction, amount, status)
      select id, renter_id, 'refund', price, 'pending' from expired
      on conflict do nothing`;
    return unpaid.count + refunded.count;
  });
}

/** The marks that match one address with another are kept 60 days after the visit was booked. */
export async function purgeAddressMarks(): Promise<number> {
  const cleared = await sql`
    update visits set address_mark = null
    where address_mark is not null and created_at < now() - make_interval(days => ${ADDRESS_DAYS + 14})`;
  return cleared.count;
}

/** Photos are kept 14 days after a visit ends, then deleted. */
export async function purgeOldPhotos(): Promise<number> {
  const deleted = await sql`
    delete from photos p using visits v
    where p.visit_id = v.id and v.ended_at < now() - interval '14 days'`;
  return deleted.count;
}
