import { sql } from "@/lib/db";
import { photoUrlIsValid } from "@/lib/photos";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(request.url);
  if (!photoUrlIsValid(id, url.searchParams.get("e"), url.searchParams.get("s"))) {
    return new Response("This photo link has expired. Reload the page.", { status: 403 });
  }
  const [photo] = await sql<{ data: Buffer }[]>`select data from photos where id = ${id}`;
  if (!photo) return new Response("This photo was deleted.", { status: 404 });
  return new Response(new Uint8Array(photo.data), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=1800" },
  });
}
