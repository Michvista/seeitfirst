import { z } from "zod";
import { signIn } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";

const body = z.object({ accessToken: z.string().min(1).max(4000) });

export async function POST(request: Request) {
  try {
    const { accessToken } = body.parse(await request.json());
    const { token, user } = await signIn(accessToken);
    return Response.json({ token, username: user.username });
  } catch (error) {
    return errorResponse(error);
  }
}
