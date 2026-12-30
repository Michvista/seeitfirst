// What may happen to a visit, and who may make it happen. The server checks every request
// against this table, and the screens use it to decide which buttons to show.

export const STATUSES = [
  "posted",
  "paid",
  "accepted",
  "at_flat",
  "report_ready",
  "closed",
  "cancelled",
  "disputed",
] as const;
export type Status = (typeof STATUSES)[number];

/** The renter booked the visit, the viewer took it, and anyone else is browsing. */
export type Role = "renter" | "viewer" | "other";

type Transition = { by: Role; from: readonly Status[]; to: Status };

export const TRANSITIONS = {
  pay: { by: "renter", from: ["posted"], to: "paid" },
  cancel: { by: "renter", from: ["posted", "paid"], to: "cancelled" },
  accept: { by: "other", from: ["paid"], to: "accepted" },
  release: { by: "viewer", from: ["accepted"], to: "paid" },
  arrive: { by: "viewer", from: ["accepted"], to: "at_flat" },
  report: { by: "viewer", from: ["at_flat"], to: "report_ready" },
  no_show: { by: "renter", from: ["accepted"], to: "cancelled" },
  close: { by: "viewer", from: ["report_ready"], to: "closed" },
  dispute: { by: "renter", from: ["report_ready", "closed"], to: "disputed" },
} as const satisfies Record<string, Transition>;
export type Move = keyof typeof TRANSITIONS;

export const MAX_QUESTIONS = 5;
export const MAX_CHECKS = 5;
export const MAX_ADVERT_PHOTOS = 3;
export const CHECK_MINUTES = 3;

export type ActionState = {
  status: Status;
  role: Role;
  checksAsked: number;
  /** A check is waiting and its three minutes are not up. */
  checkOpen: boolean;
  /** A check has no photo yet. The viewer may still answer it late, and it is marked late. */
  checkUnanswered: boolean;
  /** The time booked has passed. */
  slotOver: boolean;
};

export type Action = Exclude<Move, "close"> | "ask_check" | "answer_check" | "flag";

export function allowedActions({
  status,
  role,
  checksAsked,
  checkOpen,
  checkUnanswered,
  slotOver,
}: ActionState): Action[] {
  const actions: Action[] = [];
  for (const [move, rule] of Object.entries(TRANSITIONS) as [Move, Transition][]) {
    if (move === "close" || (move === "no_show" && !slotOver)) continue;
    if (rule.by === role && rule.from.includes(status)) actions.push(move);
  }
  if (status === "at_flat") {
    if (role === "renter" && !checkOpen && checksAsked < MAX_CHECKS) actions.push("ask_check");
    if (role === "viewer" && checkUnanswered) actions.push("answer_check");
  }
  if (role !== "other" && status !== "posted") actions.push("flag");
  return actions;
}

/** The exact address is for the renter, and for the viewer only while they have the visit. */
export function canSeeAddress(role: Role, status: Status): boolean {
  if (role === "renter") return true;
  return role === "viewer" && (status === "accepted" || status === "at_flat");
}

export const SLOTS = {
  morning: { label: "Morning, 9 to 12", start: 9, end: 12 },
  midday: { label: "Midday, 12 to 3", start: 12, end: 15 },
  afternoon: { label: "Afternoon, 3 to 6", start: 15, end: 18 },
} as const;
export type Slot = keyof typeof SLOTS;

/** Today's date in Lagos as YYYY-MM-DD. Visits are booked and checked in Lagos time. */
export function lagosDate(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(now);
}

const lagosHour = (now: Date) =>
  Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", hourCycle: "h23" }).format(now),
  );

/** True once the time booked has passed, in Lagos. */
export function slotIsOver(date: string, slot: Slot, now = new Date()): boolean {
  const today = lagosDate(now);
  return date < today || (date === today && lagosHour(now) >= SLOTS[slot].end);
}

export const DAYLIGHT = { from: 7, to: 18 };

export function isDaylight(now = new Date()): boolean {
  const hour = lagosHour(now);
  return hour >= DAYLIGHT.from && hour < DAYLIGHT.to;
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
