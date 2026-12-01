import { checkFrame } from "@/lib/frame-check";

/* Hover previews: can this page be framed? A yes or no from its headers (frame-check.ts), cached for a day. */
export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get("url") ?? "";
  const v = url.length > 2048 ? { frame: false, why: "too long" } : await checkFrame(url);
  return Response.json(v, { headers: { "cache-control": "public, max-age=86400, s-maxage=86400", "x-content-type-options": "nosniff" } });
}
