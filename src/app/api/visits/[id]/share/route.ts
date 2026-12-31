import { withUser } from "@/lib/route";
import { shareReport } from "@/lib/visits";

export const POST = withUser(async (user, _request, { id }: { id: string }) => ({
  path: `/shared/${await shareReport(user, id)}`,
}));
