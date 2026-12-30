import { after } from "next/server";
import { AppError } from "@/lib/errors";
import { acceptInput, checkInput, reasonInput, reportInput } from "@/lib/input";
import { catchUp } from "@/lib/payments";
import { withUser } from "@/lib/route";
import type { User } from "@/lib/auth";
import {
  acceptVisit,
  arrive,
  askCheck,
  cancelVisit,
  disputeVisit,
  flagVisit,
  releaseVisit,
  reportNoShow,
  submitReport,
} from "@/lib/visits";

export const maxDuration = 60;

const settleSoon = (id: string) => after(() => catchUp(id));

const actions: Record<string, (user: User, id: string, body: unknown) => Promise<void>> = {
  accept: async (user, id, body) => {
    acceptInput.parse(body);
    await acceptVisit(user, id);
  },
  release: (user, id) => releaseVisit(user, id),
  arrive: (user, id) => arrive(user, id),
  check: (user, id, body) => askCheck(user, id, checkInput.parse(body).request),
  cancel: async (user, id) => {
    await cancelVisit(user, id);
    settleSoon(id);
  },
  no_show: async (user, id) => {
    await reportNoShow(user, id);
    settleSoon(id);
  },
  report: async (user, id, body) => {
    await submitReport(user, id, reportInput.parse(body));
    settleSoon(id);
  },
  dispute: (user, id, body) => disputeVisit(user, id, reasonInput.parse(body).reason),
  flag: (user, id, body) => flagVisit(user, id, reasonInput.parse(body).reason),
};

export const POST = withUser(
  async (user, request, { id, action }: { id: string; action: string }) => {
    const run = actions[action];
    if (!run) throw new AppError(404, "Unknown action.");
    const body = request.headers.get("content-length") === "0" ? {} : await request.json().catch(() => ({}));
    await run(user, id, body);
  },
);
