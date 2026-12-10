/* The logo shown in every source pill. Known services use their own mark (the brand icons and the logos in
   public/brand/sources); our pattern pages and the web results sheet use a glyph; a site we stored an icon for shows it
   from public/link-previews/icons; any other site, one a live scan found, shows its favicon fetched by our server
   (/api/icon) so the browser never calls a third party. Pure, so it is tested. */
import type { Brand } from "@/components/brand-icons";
import { iconFor } from "./link-preview";

export type Logo = { brand: Brand } | { src: string } | { glyph: string };

const BY_HOST: [RegExp, Logo][] = [
  [/(^|\.)github\.com$/, { brand: "github" }],
  [/(^|\.)linkedin\.com$/, { brand: "linkedin" }],
  [/(^|\.)gravatar\.com$/, { brand: "gravatar" }],
  [/^news\.ycombinator\.com$/, { brand: "hackernews" }],
  [/(^|\.)keybase\.io$/, { brand: "keybase" }],
  [/(^|\.)haveibeenpwned\.com$/, { brand: "hibp" }],
  [/(^|\.)instagram\.com$/, { brand: "instagram" }],
  [/(^|\.)(x|twitter)\.com$/, { brand: "x" }],
  [/(^|\.)leakcheck\.io$/, { src: "/brand/sources/leakcheck.svg" }],
  [/(^|\.)xposedornot\.com$/, { src: "/brand/sources/xposedornot.svg" }],
  [/(^|\.)hudsonrock\.com$/, { src: "/brand/sources/hudson-rock.png" }],
];

const hostOf = (url: string) => { try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; } };

/* A plain hostname, safe to pass to /api/icon. */
export const validHost = (h: string) => /^(?=.{3,253}$)([a-z\d]([a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}$/i.test(h);

/* The url of a fact made up for a sample profile. */
export const SAMPLE = "sample:";

export function logoFor(url: string): Logo {
  if (url.startsWith("source-sheet:")) return { glyph: "globe" };
  /* A made-up preset's fact: no third-party logo, so nothing suggests a real lookup ran for a fake person. */
  if (url === SAMPLE) return { glyph: "info" };
  if (url.startsWith("/patterns")) return { glyph: "shield-alert" };
  if (url.startsWith("/")) return { glyph: "info" };
  const h = hostOf(url);
  const known = BY_HOST.find(([re]) => re.test(h));
  if (known) return known[1];
  /* A site we stored an icon for (every pattern source and case) shows it from our own files; any other site, one a live
     scan found, is fetched by our server. */
  const stored = iconFor(h);
  if (stored) return { src: stored };
  return validHost(h) ? { src: `/api/icon?host=${encodeURIComponent(h)}` } : { glyph: "globe" };
}
