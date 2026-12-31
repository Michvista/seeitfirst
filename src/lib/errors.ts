import { ZodError } from "zod";

/** A failure the person can act on. The message is shown to them as is. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = () => new AppError(404, "We could not find that visit.");

export function errorResponse(error: unknown): Response {
  if (error instanceof AppError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    return Response.json({ error: issue?.message ?? "Check the form and try again." }, { status: 400 });
  }
  // The request was not JSON.
  if (error instanceof SyntaxError) {
    return Response.json({ error: "Check the form and try again." }, { status: 400 });
  }
  // Postgres says this when an id in the address is not an id at all.
  if (error instanceof Error && "code" in error && error.code === "22P02") {
    return Response.json({ error: "We could not find that." }, { status: 404 });
  }
  console.error(error);
  return Response.json(
    { error: "Something went wrong on our side. Try again in a minute." },
    { status: 500 },
  );
}
