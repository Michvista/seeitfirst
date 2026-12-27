import { after } from "next/server";
import { settle, unsettled } from "@/lib/payments";
import { withUser } from "@/lib/route";
import { getVisit } from "@/lib/visits";

export const maxDuration = 60;

export const GET = withUser(async (user, _request, { id }: { id: string }) => {
  const visit = await getVisit(user, id);
  // Opening a visit also nudges any payout or refund for it that stopped part way.
  if (visit.payout === "failed" || visit.payout === "pending" || visit.refund === "failed" || visit.refund === "pending") {
    after(async () => {
      for (const paymentId of await unsettled(id)) await settle(paymentId);
    });
  }
  return visit;
});
