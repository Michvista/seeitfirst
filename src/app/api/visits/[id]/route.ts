import { after } from "next/server";
import { catchUp } from "@/lib/payments";
import { withUser } from "@/lib/route";
import { getVisit } from "@/lib/visits";

export const maxDuration = 60;

export const GET = withUser(async (user, _request, { id }: { id: string }) => {
  const visit = await getVisit(user, id);
  // Opening a visit also nudges any payment for it that stopped part way.
  const unfinished = [visit.payout, visit.refund].some((state) => state && state !== "completed");
  const mayHavePaid = visit.role === "renter" && ["posted", "cancelled"].includes(visit.status);
  if (unfinished || mayHavePaid) after(() => catchUp(id));
  return visit;
});
