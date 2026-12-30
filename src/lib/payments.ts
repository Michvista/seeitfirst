import "server-only";
import type { User } from "./auth";
import { sql } from "./db";
import { AppError } from "./errors";
import { lagosDate } from "./rules";
import { pi } from "./pi";
import { PiApiError, type PaymentDTO } from "./pi/types";

export const FEE_MEMO = "See It First visit";

// The renter pays the visit fee to the app, through Pi Browser (user to app).

type Fee = { payment: PaymentDTO; visitId: string };

async function feeFor(user: User, paymentId: string) {
  const payment = await pi().platform.getPayment(paymentId);
  const visitId = typeof payment.metadata?.visitId === "string" ? payment.metadata.visitId : null;
  if (payment.direction !== "user_to_app" || payment.user_uid !== user.piUid || !visitId) {
    throw new AppError(403, "This payment is not yours.");
  }
  const [visit] = await sql<{ id: string; renter_id: string; price: string; status: string; date: string }[]>`
    select id, renter_id, price, status, to_char(visit_date, 'YYYY-MM-DD') as date from visits where id = ${visitId}`;
  if (!visit || visit.renter_id !== user.id) throw new AppError(403, "This payment is not yours.");
  if (Number(payment.amount) !== Number(visit.price)) {
    throw new AppError(400, "The amount does not match the visit price.");
  }
  return { payment, visit };
}

/** Pi asks us to approve before the renter can sign. Check everything first. */
export async function approveFee(user: User, paymentId: string): Promise<void> {
  const { payment, visit } = await feeFor(user, paymentId);
  if (visit.status === "cancelled") throw new AppError(409, "This visit was cancelled.");
  if (visit.status !== "posted") throw new AppError(409, "This visit is already paid for.");
  if (visit.date < lagosDate()) throw new AppError(409, "This visit's day has passed. Book a new one.");
  await sql.begin(async (tx) => {
    // An earlier attempt the renter walked away from gives way to this one.
    await tx`
      update payments set status = 'cancelled', updated_at = now()
      where visit_id = ${visit.id} and direction = 'visit_fee'
        and status in ('pending', 'approved') and pi_payment_id <> ${paymentId}`;
    await tx`
      insert into payments (visit_id, user_id, direction, amount, pi_payment_id, status)
      values (${visit.id}, ${user.id}, 'visit_fee', ${visit.price}, ${paymentId}, 'approved')
      on conflict (pi_payment_id) do nothing`;
  });
  await pi().platform.approve(payment.identifier);
}

/** The renter signed. Only Pi's servers saying "complete" makes the visit paid. */
export async function completeFee(user: User, paymentId: string, txid: string): Promise<string> {
  const { payment, visit } = await feeFor(user, paymentId);
  await finishFee({ payment, visitId: visit.id }, txid);
  return visit.id;
}

/** Safe to run again: a payment Pi already completed only has its result saved. */
async function finishFee({ payment, visitId }: Fee, txid: string): Promise<void> {
  const completed = payment.status.developer_completed
    ? payment
    : await pi().platform.complete(payment.identifier, txid);
  if (!completed.status.developer_completed) {
    throw new AppError(502, "Pi has not confirmed the payment yet. Try again in a minute.");
  }
  await sql.begin(async (tx) => {
    await tx`
      update payments set status = 'completed', txid = ${txid}, updated_at = now()
      where pi_payment_id = ${payment.identifier}`;
    const [paid] = await tx`
      update visits set status = 'paid', paid_at = now()
      where id = ${visitId} and status = 'posted'
      returning id`;
    // The visit was cancelled while the renter was signing, so the Pi goes back.
    if (!paid) {
      await tx`
        insert into payments (visit_id, user_id, direction, amount, status)
        select id, renter_id, 'refund', price, 'pending' from visits
        where id = ${visitId} and status = 'cancelled'
        on conflict do nothing`;
    }
  });
}

/** Pi found a payment the renter signed but we never completed, e.g. the app closed. */
export async function resumeFee(user: User, paymentId: string): Promise<string> {
  const { payment, visit } = await feeFor(user, paymentId);
  const txid = payment.transaction?.txid;
  if (!txid) throw new AppError(409, "That payment was never sent, so there is nothing to finish.");
  await finishFee({ payment, visitId: visit.id }, txid);
  return visit.id;
}

/**
 * Fees we approved but never saw finish. Pi knows whether the renter signed, so ask it. This
 * catches a renter whose phone died after signing, and a crash between Pi's answer and ours.
 */
export async function recoverFees(visitId?: string): Promise<void> {
  const rows = await sql<{ visit_id: string; pi_payment_id: string }[]>`
    update payments set updated_at = now()
    where id in (
      select id from payments
      where direction = 'visit_fee' and status = 'approved'
        and updated_at < now() - interval '1 minute' and created_at > now() - interval '30 days'
        ${visitId ? sql`and visit_id = ${visitId}` : sql``}
      order by updated_at limit 20)
    returning visit_id, pi_payment_id`;
  for (const row of rows) {
    try {
      const payment = await pi().platform.getPayment(row.pi_payment_id);
      if (payment.transaction?.txid) {
        await finishFee({ payment, visitId: row.visit_id }, payment.transaction.txid);
      }
    } catch (error) {
      console.error(`Fee ${row.pi_payment_id} could not be checked`, error);
    }
  }
}

// The app pays viewers and refunds renters (app to user). Pi allows this on its test network.
// Each step is saved before the next, so a crash at any point can pick up where it stopped
// without paying twice.

export async function queueAppPayment(
  visitId: string,
  userId: string,
  direction: "payout" | "refund",
  amount: string,
) {
  await sql`
    insert into payments (visit_id, user_id, direction, amount, status)
    values (${visitId}, ${userId}, ${direction}, ${amount}, 'pending')
    on conflict do nothing`;
}

type AppPaymentRow = {
  id: string;
  visit_id: string;
  direction: "payout" | "refund";
  amount: string;
  pi_payment_id: string | null;
  pi_uid: string;
};

export async function settle(paymentRowId: string): Promise<"completed" | "failed" | "busy"> {
  const [row] = await sql<AppPaymentRow[]>`
    update payments p set locked_until = now() + interval '2 minutes', updated_at = now()
    from users u
    where p.id = ${paymentRowId} and u.id = p.user_id
      and p.direction in ('payout', 'refund')
      and p.status not in ('completed', 'cancelled')
      and (p.locked_until is null or p.locked_until < now())
    returning p.id, p.visit_id, p.direction, p.amount, p.pi_payment_id, u.pi_uid`;
  if (!row) return "busy";

  const { platform, chain } = pi();
  try {
    let payment: PaymentDTO;
    if (row.pi_payment_id) {
      payment = await platform.getPayment(row.pi_payment_id);
    } else {
      payment = await platform.createAppPayment({
        amount: Number(row.amount),
        memo: row.direction === "payout" ? "Paid for a flat visit" : "Refund for a flat visit",
        metadata: { visitId: row.visit_id, direction: row.direction },
        uid: row.pi_uid,
      });
      if (payment.metadata?.visitId !== row.visit_id) {
        throw new Error(`Pi has another payment open for this user: ${payment.identifier}`);
      }
      await sql`
        update payments set pi_payment_id = ${payment.identifier}, status = 'approved'
        where id = ${row.id}`;
    }

    let txid = payment.transaction?.txid ?? (await chain.findSent(payment));
    if (!txid) {
      txid = await chain.send(payment);
      await sql`update payments set txid = ${txid}, status = 'submitted' where id = ${row.id}`;
    }
    if (!payment.status.developer_completed) await platform.complete(payment.identifier, txid);

    await sql.begin(async (tx) => {
      await tx`
        update payments set status = 'completed', txid = ${txid}, error = null, locked_until = null,
          updated_at = now()
        where id = ${row.id}`;
      if (row.direction === "payout") {
        // A disputed visit stays disputed, but the address goes either way.
        await tx`
          update visits set address = null, ended_at = coalesce(ended_at, now()),
            status = case when status = 'report_ready' then 'closed' else status end
          where id = ${row.visit_id}`;
      }
    });
    return "completed";
  } catch (error) {
    const message =
      error instanceof PiApiError ? error.message : error instanceof Error ? error.message : "unknown";
    console.error(`Payment ${row.id} did not finish`, error);
    await sql`
      update payments set status = 'failed', error = ${message}, locked_until = null, updated_at = now()
      where id = ${row.id}`;
    return "failed";
  }
}

/** Finishes whatever is owed for a visit: a fee that stopped part way, then a payout or refund. */
export async function catchUp(visitId: string): Promise<void> {
  await recoverFees(visitId);
  for (const id of await unsettled(visitId)) await settle(id);
}

/** App payments that stopped part way and nobody is working on now. */
export async function unsettled(visitId?: string): Promise<string[]> {
  const rows = await sql<{ id: string }[]>`
    select id from payments
    where direction in ('payout', 'refund') and status not in ('completed', 'cancelled')
      and (locked_until is null or locked_until < now())
      and (status = 'pending' or updated_at < now() - interval '1 minute')
      ${visitId ? sql`and visit_id = ${visitId}` : sql``}
    order by created_at limit 20`;
  return rows.map((r) => r.id);
}
