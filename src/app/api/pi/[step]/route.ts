import { after } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { approveFee, catchUp, completeFee, resumeFee } from "@/lib/payments";
import { withUser } from "@/lib/route";

const body = z.object({
  paymentId: z.string().min(1).max(2000),
  txid: z.string().min(1).max(200).optional(),
});

export const maxDuration = 60;

// Called by the screens from the Pi SDK's payment callbacks.
export const POST = withUser(async (user, request, { step }: { step: string }) => {
  const { paymentId, txid } = body.parse(await request.json());
  if (step === "approve") return approveFee(user, paymentId);
  if (step === "complete") {
    if (!txid) throw new AppError(400, "The transaction id is missing.");
    const visitId = await completeFee(user, paymentId, txid);
    after(() => catchUp(visitId));
    return;
  }
  if (step === "incomplete") {
    const visitId = await resumeFee(user, paymentId);
    after(() => catchUp(visitId));
    return;
  }
  throw new AppError(404, "Unknown payment step.");
});
