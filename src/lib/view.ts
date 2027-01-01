// The one shape the screens receive for a visit. Each person sees only what their role allows.

import { isLate } from "./checks";
import type { DoorRole, ReportInput } from "./input";
import { allowedActions, canSeeAddress, slotIsOver, type Action, type Role, type Slot, type Status } from "./rules";

export type VisitRow = {
  id: string;
  renter_id: string;
  viewer_id: string | null;
  renter_name: string;
  viewer_name: string | null;
  area: string;
  address: string | null;
  visit_date: string;
  slot: Slot;
  questions: string[];
  price: string;
  status: Status;
  arrived_at: Date | null;
};

export type CheckRow = {
  id: string;
  instruction: string;
  code: string;
  issued_at: Date;
  due_at: Date;
  answered_at: Date | null;
  photo_id: string | null;
};

export type ReportRow = {
  same_as_advert: ReportInput["sameAsAdvert"];
  answers: ReportInput["answers"];
  notes: ReportInput["notes"];
  door_opened_by: DoorRole;
  left_early: boolean;
  created_at: Date;
};

export type PaymentState = "pending" | "approved" | "submitted" | "completed" | "cancelled" | "failed";

/** Other people who booked a visit to the same address lately. */
export type SameAddress = { renters: number; not_as_advertised: number; as_advertised: number };

export type VisitView = {
  id: string;
  role: Role;
  status: Status;
  area: string;
  address: string | null;
  date: string;
  slot: Slot;
  questions: string[];
  price: number;
  renter: string;
  viewer: string | null;
  arrivedAt: string | null;
  advertPhotos: string[];
  sameAddress: SameAddress | null;
  checks: {
    id: string;
    instruction: string;
    code: string;
    issuedAt: string;
    dueAt: string;
    answeredAt: string | null;
    late: boolean;
    photo: string | null;
  }[];
  report: null | {
    sameAsAdvert: ReportInput["sameAsAdvert"];
    answers: { question: string; text: string; photo: string | null }[];
    notes: ReportInput["notes"];
    doorOpenedBy: DoorRole;
    leftEarly: boolean;
    createdAt: string;
  };
  payout: PaymentState | null;
  refund: PaymentState | null;
  actions: Action[];
};

export function roleOf(visit: Pick<VisitRow, "renter_id" | "viewer_id">, userId: string): Role {
  if (visit.renter_id === userId) return "renter";
  if (visit.viewer_id === userId) return "viewer";
  return "other";
}

export function buildView(input: {
  visit: VisitRow;
  userId: string;
  checks: CheckRow[];
  advertPhotoIds: string[];
  /** Every photo there still is. They are deleted 14 days after a visit, and the report stays. */
  photoIds: Set<string>;
  report: ReportRow | null;
  payments: { direction: string; status: PaymentState }[];
  sameAddress?: SameAddress | null;
  photoUrl: (id: string) => string;
  now: Date;
}): VisitView {
  const { visit, checks, report, photoUrl, now } = input;
  const role = roleOf(visit, input.userId);
  const involved = role !== "other";
  // A browsing viewer sees where and when, not the advert, which could identify the flat.
  const seesAdvert = involved;
  const checkOpen = checks.some((c) => !c.answered_at && !isLate(c.due_at, null, now));
  const payment = (direction: string) =>
    input.payments.find((p) => p.direction === direction && p.status !== "cancelled")?.status ?? null;

  return {
    id: visit.id,
    role,
    status: visit.status,
    area: visit.area,
    address: canSeeAddress(role, visit.status) ? visit.address : null,
    date: visit.visit_date,
    slot: visit.slot,
    questions: visit.questions,
    price: Number(visit.price),
    renter: visit.renter_name,
    viewer: visit.viewer_name,
    arrivedAt: visit.arrived_at?.toISOString() ?? null,
    sameAddress: role === "renter" ? (input.sameAddress ?? null) : null,
    advertPhotos: seesAdvert ? input.advertPhotoIds.map((id) => photoUrl(id)) : [],
    checks: involved
      ? checks.map((c) => ({
          id: c.id,
          instruction: c.instruction,
          code: c.code,
          issuedAt: c.issued_at.toISOString(),
          dueAt: c.due_at.toISOString(),
          answeredAt: c.answered_at?.toISOString() ?? null,
          late: c.answered_at ? isLate(c.due_at, c.answered_at, now) : false,
          photo: c.photo_id ? photoUrl(c.photo_id) : null,
        }))
      : [],
    report:
      involved && report
        ? {
            sameAsAdvert: report.same_as_advert,
            answers: visit.questions.map((question, i) => {
              const answer = report.answers[i];
              return {
                question,
                text: answer?.text ?? "",
                photo: answer?.photoId && input.photoIds.has(answer.photoId) ? photoUrl(answer.photoId) : null,
              };
            }),
            notes: report.notes,
            doorOpenedBy: report.door_opened_by,
            leftEarly: report.left_early,
            createdAt: report.created_at.toISOString(),
          }
        : null,
    payout: involved ? payment("payout") : null,
    refund: role === "renter" ? payment("refund") : null,
    actions: allowedActions({
      status: visit.status,
      role,
      checksAsked: checks.length,
      checkOpen,
      checkUnanswered: checks.some((c) => !c.answered_at),
      slotOver: slotIsOver(visit.visit_date, visit.slot, now),
    }),
  };
}

/** A visit in a list: enough to choose, nothing private. */
export type VisitSummary = Pick<
  VisitView,
  "id" | "role" | "status" | "area" | "date" | "slot" | "price"
> & { questionCount: number };
