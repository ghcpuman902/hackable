import { validHost } from "@/lib/source-logo";

/* Favicons and Gravatar photos for source pills and previews, fetched by our server so the browser never talks to a
   third party host. host: a site's favicon (Google's favicon service). avatar: a Gravatar photo URL only.
   Image types only, 256KB cap, 3s, cached for a day. */
const CAP = 256 * 1024;
const GRAVATAR = /^https:\/\/(?:[a-z\d]+\.)?gravatar\.com\/avatar\/[a-f\d]{32,64}(?:\?[\w=&%.-]*)?$/i;

/* A site with no favicon gets a plain globe, so a pill never shows a broken image. */
const GLOBE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#737373" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`;
const globe = () => new Response(GLOBE, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const host = q.get("host") ?? "";
  const avatar = q.get("avatar") ?? "";
  const url = validHost(host) ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`
    : GRAVATAR.test(avatar) ? avatar : null;
  if (!url) return new Response(null, { status: 404 });
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000), headers: { accept: "image/*" }, next: { revalidate: 86400 } });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(png|jpe?g|webp|gif|x-icon|vnd\.microsoft\.icon|svg\+xml)/i.test(type)) return validHost(host) ? globe() : new Response(null, { status: 404 });
    const buf = await res.arrayBuffer();
    if (buf.byteLength > CAP) return validHost(host) ? globe() : new Response(null, { status: 413 });
    return new Response(buf, { headers: { "content-type": type, "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
  } catch { return validHost(host) ? globe() : new Response(null, { status: 504 }); }
}
