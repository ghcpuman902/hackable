import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { validHost } from "./source-logo";

/* Can a page be shown in a hover preview? Read from its response headers only (X-Frame-Options and CSP
   frame-ancestors), never its body. Guarded against server side request forgery: https only, a real host name (no IP
   literal), every address it resolves to public, redirects followed by hand and checked again, 3 seconds in all. */
export type FrameVerdict = { frame: boolean; why: string };

const PRIVATE_V4: [number, number][] = [[0x00000000, 8], [0x0a000000, 8], [0x64400000, 10], [0x7f000000, 8], [0xa9fe0000, 16], [0xac100000, 12],
  [0xc0000000, 24], [0xc0000200, 24], [0xc0a80000, 16], [0xc6120000, 15], [0xc6336400, 24], [0xcb007100, 24], [0xe0000000, 4], [0xf0000000, 4]];
export function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) {
    const n = ip.split(".").reduce((a, o) => (a << 8) + Number(o), 0) >>> 0;
    return PRIVATE_V4.some(([base, bits]) => (n & (~0 << (32 - bits))) >>> 0 === base);
  }
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)?.[1];
    if (mapped) return isPrivateAddress(mapped);
    return v === "::" || v === "::1" || /^(fc|fd|fe[89ab]|ff)/.test(v) || v.startsWith("64:ff9b:") || v.startsWith("2001:db8") || v.startsWith("::ffff:");
  }
  return true;
}

/* A url we will look at: https, a valid public looking host, no credentials, default port. */
export function checkable(raw: string): URL | null {
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return null;
  const h = u.hostname.toLowerCase();
  if (isIP(h.replace(/^\[|\]$/g, "")) || !validHost(h) || /(^|\.)(localhost|local|internal|home|lan|corp)$/.test(h)) return null;
  return u;
}

/* What the headers say: any X-Frame-Options, or a frame-ancestors list without a wildcard, means no. */
export function frameAllowed(headers: Headers): FrameVerdict {
  if (headers.get("x-frame-options")) return { frame: false, why: "x-frame-options" };
  const csp = headers.get("content-security-policy") ?? "";
  const fa = csp.split(/[;,]/).map((d) => d.trim().toLowerCase()).find((d) => d.startsWith("frame-ancestors"));
  if (fa) {
    const srcs = fa.split(/\s+/).slice(1);
    if (!srcs.some((s) => s === "*" || s === "https:")) return { frame: false, why: "frame-ancestors" };
  }
  const type = headers.get("content-type") ?? "";
  if (type && !/text\/html|application\/xhtml/i.test(type)) return { frame: false, why: "not a web page" };
  return { frame: true, why: "allowed" };
}

async function publicHost(host: string): Promise<boolean> {
  try {
    const addrs = await lookup(host, { all: true, verbatim: true });
    return addrs.length > 0 && addrs.every((a) => !isPrivateAddress(a.address));
  } catch { return false; }
}

const DAY = 86_400_000;
const memo = new Map<string, { at: number; v: FrameVerdict }>();

export async function checkFrame(raw: string, fetcher: typeof fetch = fetch): Promise<FrameVerdict> {
  const first = checkable(raw);
  if (!first) return { frame: false, why: "not allowed" };
  const key = first.href;
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < DAY) return hit.v;
  const signal = AbortSignal.timeout(3000);
  let url: URL | null = first;
  let v: FrameVerdict = { frame: false, why: "too many redirects" };
  try {
    for (let hop = 0; hop < 4 && url; hop++) {
      if (!(await publicHost(url.hostname))) { v = { frame: false, why: "private address" }; break; }
      const res: Response = await fetcher(url.href, { method: "GET", redirect: "manual", signal, cache: "no-store",
        headers: { accept: "text/html", "user-agent": "Mozilla/5.0 (compatible; HackablePreview/1.0)" } });
      res.body?.cancel().catch(() => {});
      if (res.status >= 300 && res.status < 400) {
        const loc: string | null = res.headers.get("location");
        url = loc ? checkable(new URL(loc, url).href) : null;
        if (!url) { v = { frame: false, why: "redirect not allowed" }; break; }
        continue;
      }
      v = res.ok ? frameAllowed(res.headers) : { frame: false, why: `status ${res.status}` };
      break;
    }
  } catch { v = { frame: false, why: "no answer" }; }
  if (memo.size > 2000) memo.clear();
  memo.set(key, { at: Date.now(), v });
  return v;
}
