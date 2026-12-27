import { newVisitInput } from "@/lib/input";
import { withUser } from "@/lib/route";
import { createVisit, listVisits } from "@/lib/visits";

export const GET = withUser((user) => listVisits(user));

export const POST = withUser(async (user, request) => ({
  id: await createVisit(user, newVisitInput.parse(await request.json())),
}));
