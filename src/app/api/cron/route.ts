import { config } from "@/lib/config";
import { recoverFees, settle, unsettled } from "@/lib/payments";
import { expireStale, purgeAddressMarks, purgeOldPhotos } from "@/lib/visits";

export const maxDuration = 300;

// Vercel calls this once a day with the CRON_SECRET.
export async function GET(request: Request) {
  const secret = config().CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Not allowed", { status: 401 });
  }
  // Fees first, so a visit someone did pay for is refunded when it expires.
  await recoverFees();
  const expired = await expireStale();
  const settled = [];
  for (const id of await unsettled()) settled.push(await settle(id));
  const purged = await purgeOldPhotos();
  const marks = await purgeAddressMarks();
  return Response.json({ expired, settled, purged, marks });
}
