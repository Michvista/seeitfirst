import { MAX_PHOTO_BYTES } from "@/lib/photos";
import { readBytes, withUser } from "@/lib/route";
import { answerCheck } from "@/lib/visits";

export const POST = withUser(
  async (user, request, { id, checkId }: { id: string; checkId: string }) => {
    await answerCheck(user, id, checkId, await readBytes(request, MAX_PHOTO_BYTES));
  },
);
