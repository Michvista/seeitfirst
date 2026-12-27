import { AppError } from "@/lib/errors";
import { MAX_PHOTO_BYTES } from "@/lib/photos";
import { readBytes, withUser } from "@/lib/route";
import { addPhoto } from "@/lib/visits";

export const POST = withUser(async (user, request, { id }: { id: string }) => {
  const kind = new URL(request.url).searchParams.get("kind");
  if (kind !== "advert" && kind !== "answer") throw new AppError(400, "Unknown kind of photo.");
  return { id: await addPhoto(user, id, kind, await readBytes(request, MAX_PHOTO_BYTES)) };
});
