/* Fetches the Open Graph card data and the site icons for every external link the app prints from its own data, and
   stores them in the repo, so the browser never asks a third party for a link's image or icon.

     node --no-warnings --import ./scripts/ts-register.mjs scripts/fetch-link-previews.mjs [--refresh] [--only text]

   Needs ImageMagick (magick). Without --refresh only addresses and hosts missing from the data are fetched, so
   adding a case or a source (or a link in a sample report) and running this once is enough. --refresh fetches everything again. --only text limits
   the run to addresses that contain the text.

   Writes:
     src/data/link-cards.json         one entry per real case address: Open Graph title, site name and the stored image
     src/data/link-icons.json         the hosts that have a stored icon
     public/link-previews/<hash>.webp card images, 640 by 335, cropped to the card's fixed shape
     public/link-previews/icons/<host>.png  site icons, 64 by 64
   A page that cannot be fetched (bot blocking, 404, timeout) is kept in link-cards.json without an image, so the card
   shows its tidy fallback; the run prints each one. */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public/link-previews");
const CARDS = path.join(ROOT, "src/data/link-cards.json");
const ICONS = path.join(ROOT, "src/data/link-icons.json");
const UA = "HackableLinkPreview/1.0 (+https://mangle-hackable.vercel.app; one off build step)";
const IMG_W = 640, IMG_H = 335; /* 1.91 to 1, the Open Graph standard */
const REFRESH = process.argv.includes("--refresh");
const ONLY = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : "";

const { CATALOGUE_BY_ID } = await import("../src/data/pattern-catalogue.ts");
const { PATTERN_RESOURCES } = await import("../src/data/pattern-resources.ts");
const fraud = JSON.parse(await readFile(path.join(ROOT, "src/lib/fraud-patterns.json"), "utf8"));

const cases = [...new Set([...CATALOGUE_BY_ID.values()].flatMap((p) => p.cases.map((c) => c.url)))];
/* The cached sample reports (Tim Cook, Jensen Huang and the rest) cite real pages too. */
const sampleUrls = (await Promise.all(["preset-reports.ts", "preset-findings.ts"].map((f) => readFile(path.join(ROOT, "src/lib", f), "utf8"))))
  .flatMap((t) => t.match(/https?:\/\/[^\s"'`)>\]\\]+/g) ?? []).map((u) => u.replace(/[.,;]+$/, ""));
const others = [...new Set([...Object.values(PATTERN_RESOURCES).flat().map((r) => r.url), ...fraud.patterns.flatMap((p) => p.sources), ...sampleUrls])];
const hostOf = (u) => new URL(u).hostname.toLowerCase().replace(/^www\./, "");

const readJson = async (f, d) => { try { return JSON.parse(await readFile(f, "utf8")); } catch { return d; } };
const cards = REFRESH ? {} : await readJson(CARDS, {});
const icons = new Set(REFRESH ? [] : await readJson(ICONS, []));
await mkdir(path.join(OUT, "icons"), { recursive: true });

async function get(url, { binary = false, max = 6 * 1024 * 1024 } = {}) {
  const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15000), headers: { "user-agent": UA, accept: binary ? "image/*,*/*;q=0.5" : "text/html,application/xhtml+xml" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (binary && !/^image\//i.test(res.headers.get("content-type") ?? "")) throw new Error("not an image");
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.byteLength > max) throw new Error("too large");
  return { buf, type: res.headers.get("content-type") ?? "", url: res.url };
}

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
function metaTags(html) {
  const head = html.slice(0, 400000);
  const metas = {};
  for (const m of head.matchAll(/<meta\s+[^>]*>/gi)) {
    const t = m[0];
    const key = /(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(t)?.[1]?.toLowerCase();
    const val = /content\s*=\s*"([^"]*)"|content\s*=\s*'([^']*)'/i.exec(t);
    if (key && val && !(key in metas)) metas[key] = decode(val[1] ?? val[2] ?? "");
  }
  const links = [...head.matchAll(/<link\s+[^>]*>/gi)].map((m) => ({
    rel: (/rel\s*=\s*["']([^"']+)["']/i.exec(m[0])?.[1] ?? "").toLowerCase(),
    href: /href\s*=\s*["']([^"']+)["']/i.exec(m[0])?.[1],
    sizes: /sizes\s*=\s*["']([^"']+)["']/i.exec(m[0])?.[1] ?? "",
  })).filter((l) => l.href);
  const title = decode(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1] ?? "");
  return { metas, links, title };
}
const abs = (href, base) => { try { return href ? new URL(decode(href), base).href : null; } catch { return null; } };

/* magick picks the decoder from the file name, so the scratch file gets the right extension. */
const extFor = (type, url) => (/icon|ico/i.test(type) || /\.ico(\?|$)/i.test(url) ? "ico" : /png/i.test(type) ? "png" : /jpe?g/i.test(type) ? "jpg" : /webp/i.test(type) ? "webp" : /gif/i.test(type) ? "gif" : /avif/i.test(type) ? "avif" : /svg/i.test(type) ? "svg" : "img");

async function toWebp(buf, out, ext) {
  const tmp = `${out}.src.${ext}`;
  await writeFile(tmp, buf);
  try {
    const { stdout } = await run("magick", ["identify", "-format", "%w %h", `${tmp}[0]`]);
    const [w, h] = stdout.trim().split(" ").map(Number);
    const ratio = w / h;
    if (w < 400 || ratio < 1.4 || ratio > 2.4) throw new Error(`image ${w}x${h} does not suit the card`);
    await run("magick", [`${tmp}[0]`, "-auto-orient", "-background", "white", "-alpha", "remove", "-resize", `${IMG_W}x${IMG_H}^`, "-gravity", "center", "-extent", `${IMG_W}x${IMG_H}`, "-strip", "-quality", "74", "-define", "webp:method=6", out]);
  } finally { await rm(tmp, { force: true }); }
}

/* The largest frame of an icon file, as a 64 by 64 png on transparent. */
async function toIcon(buf, out, ext) {
  const tmp = `${out}.src.${ext}`;
  await writeFile(tmp, buf);
  try {
    const { stdout } = await run("magick", ["identify", "-format", "%w %h\n", tmp]);
    const sizes = stdout.trim().split("\n").map((l) => Number(l.split(" ")[0]));
    const at = sizes.indexOf(Math.max(...sizes));
    if (!(sizes[at] >= 16)) throw new Error("icon too small");
    await run("magick", ["-background", "none", `${tmp}[${at}]`, "-resize", "64x64", "-gravity", "center", "-extent", "64x64", "-strip", "-define", "png:compression-level=9", out]);
  } finally { await rm(tmp, { force: true }); }
}

/* One icon per host, from the page's own link tags (a touch icon first, it is the sharpest), then /favicon.ico. */
async function fetchIcon(host, page) {
  const file = path.join(OUT, "icons", `${host}.png`);
  const tried = new Set();
  const cand = [];
  if (page) {
    const rank = (l) => (l.rel.includes("apple-touch-icon") ? 0 : l.href.endsWith(".svg") ? 9 : 1);
    for (const l of page.links.filter((x) => x.rel.split(/\s+/).some((r) => r === "icon" || r === "shortcut" || r.startsWith("apple-touch-icon"))).sort((a, b) => rank(a) - rank(b))) {
      const u = abs(l.href, page.url); if (u && !u.endsWith(".svg")) cand.push(u);
    }
  }
  cand.push(`https://${host}/favicon.ico`, `https://www.${host}/favicon.ico`);
  if (!page) { const home = await get(`https://${host}/`).catch(() => null); if (home) for (const l of metaTags(home.buf.toString("utf8")).links.filter((x) => /icon/.test(x.rel) && !x.href.endsWith(".svg"))) { const u = abs(l.href, home.url); if (u) cand.unshift(u); } }
  for (const u of cand) {
    if (tried.has(u)) continue; tried.add(u);
    try { const r = await get(u, { binary: true, max: 1024 * 1024 }); await toIcon(r.buf, file, extFor(r.type, u)); return true; } catch { /* try the next */ }
  }
  return false;
}

const pages = new Map(); /* url -> parsed page or null */
async function page(url) {
  if (pages.has(url)) return pages.get(url);
  let p = null;
  try { const r = await get(url); p = { ...metaTags(r.buf.toString("utf8")), url: r.url }; } catch (e) { p = { error: String(e.message ?? e) }; }
  pages.set(url, p);
  return p;
}

const want = (u) => !ONLY || u.includes(ONLY);
const failures = [];
const queue = (list, fn, n = 6) => { const it = list[Symbol.iterator](); return Promise.all(Array.from({ length: n }, async () => { for (let x = it.next(); !x.done; x = it.next()) await fn(x.value); })); };

/* Cards: every real case. */
await queue(cases.filter((u) => want(u) && (REFRESH || !cards[u]?.image)), async (url) => {
  const p = await page(url);
  if (p.error) { cards[url] = { status: p.error }; failures.push(`${url}  page: ${p.error}`); return; }
  const m = p.metas;
  const entry = { status: "ok", title: m["og:title"] || m["twitter:title"] || p.title || undefined, site: m["og:site_name"] || undefined };
  const img = abs(m["og:image"] || m["og:image:url"] || m["twitter:image"] || m["twitter:image:src"] || "", p.url);
  if (img) {
    const name = `${createHash("sha1").update(url).digest("hex").slice(0, 10)}.webp`;
    try { const r = await get(img, { binary: true }); await toWebp(r.buf, path.join(OUT, name), extFor(r.type, img)); entry.image = `/link-previews/${name}`; entry.width = IMG_W; entry.height = IMG_H; }
    catch (e) { entry.status = `no image: ${e.message ?? e}`; failures.push(`${url}  image: ${e.message ?? e}`); }
  } else { entry.status = "no image"; failures.push(`${url}  image: the page names none`); }
  cards[url] = entry;
});

/* Icons: every host the app prints a link for (cases, further reading, pattern sources, sample reports). */
const byHost = new Map();
for (const u of [...cases, ...others]) { if (!want(u)) continue; const h = hostOf(u); byHost.set(h, [...(byHost.get(h) ?? []), u]); }
const lost = [];
await queue([...byHost], async ([host, urls]) => {
  if (!REFRESH && icons.has(host)) return;
  let pg = null;
  for (const u of urls) { const p = await page(u); if (p && !p.error) { pg = p; break; } }
  if (await fetchIcon(host, pg)) icons.add(host); else { icons.delete(host); lost.push(host); }
});

const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(CARDS, JSON.stringify(sorted(cards), null, 1) + "\n");
await writeFile(ICONS, JSON.stringify([...icons].sort(), null, 1) + "\n");
console.log(`cards ${Object.keys(cards).length} (${Object.values(cards).filter((c) => c.image).length} with an image), icons ${icons.size}`);
if (failures.length) console.log(`\nPages or images that failed (they show the fallback):\n${failures.join("\n")}`);
if (lost.length) console.log(`\nHosts with no icon (they show a plain globe):\n${lost.join("\n")}`);
