import "server-only";
import { currentUser, type User } from "./auth";
import { errorResponse } from "./errors";

/** Runs a handler for a signed-in person and turns failures into JSON the screens can show. */
export function withUser<Params>(
  handler: (user: User, request: Request, params: Params) => Promise<unknown>,
) {
  return async (request: Request, context: { params: Promise<Params> }) => {
    try {
      const user = await currentUser(request);
      const result = await handler(user, request, await context.params);
      return Response.json(result ?? { ok: true });
    } catch (error) {
      return errorResponse(error);
    }
  };
}

export async function readBytes(request: Request, max: number): Promise<Uint8Array> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > max) return new Uint8Array(max + 1);
  return new Uint8Array(await request.arrayBuffer());
}
