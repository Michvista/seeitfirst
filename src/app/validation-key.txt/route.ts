import { config } from "@/lib/config";

// Pi's developer portal checks this file to confirm we own the domain.
export const dynamic = "force-dynamic";

export function GET() {
  const key = config().PI_VALIDATION_KEY;
  if (!key) return new Response("Not set up", { status: 404 });
  return new Response(key, { headers: { "Content-Type": "text/plain" } });
}
