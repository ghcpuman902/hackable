/* The second search (server only): look for a person's PUBLICLY listed email after the name search, and in a scan
   that has no email. Sources: one or two Tavily searches with page text (the person's name or handle with "email"
   or "contact"); the home page of their own site (a domain named after them, or their GitHub profile's site), read
   as HTML so mailto links count; and the public GitHub profile email and public commit author emails of a handle
   we trust (one given, or the only GitHub user with that name).
   Every address is validated and must belong to the person (public-email.ts), and keeps the URL it was seen on.
   6s in all, never blocks the main results, cached 30 minutes, at most 20 new searches a minute per server. */
import { pickPublicEmails, sourceHost, type EmailPerson, type PublicEmail } from "./public-email";

const MS = 6000;
const CACHE_MS = 30 * 60 * 1000;
const PER_MIN = 20;
const PAGE_CHARS = 60_000;
const UA = "innovators-guild-retail-ai/0.1 (local hackathon demo)";
const cache = new Map<string, { t: number; p: Promise<PublicEmail[]> }>();
let recent: number[] = [];

type Page = { url: string; text: string; weight?: number };

async function tavilyPages(query: string, key: string, signal: AbortSignal): Promise<Page[]> {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST", signal, cache: "no-store",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}`, "user-agent": UA },
    body: JSON.stringify({ query, max_results: 6, search_depth: "basic", include_raw_content: "text" }),
  });
  if (!res.ok) throw new Error(`Tavily ${res.status}`);
  const data = (await res.json()) as { results?: { url: string; content?: string; raw_content?: string | null }[] };
  return (data.results ?? []).map((r) => ({ url: r.url, text: `${r.content ?? ""}\n${(r.raw_content ?? "").slice(0, PAGE_CHARS)}` }));
}

const ghHeaders = (): Record<string, string> => ({
  accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": UA,
  ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
});

/* The public profile email (and its site), and author emails on the user's public commits, each cited by commit URL. */
async function githubPages(login: string, signal: AbortSignal): Promise<{ pages: Page[]; blog: string | null }> {
  const enc = encodeURIComponent(login);
  const [user, commits] = await Promise.all([
    fetch(`https://api.github.com/users/${enc}`, { signal, cache: "no-store", headers: ghHeaders() }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch(`https://api.github.com/search/commits?per_page=20&sort=author-date&q=${encodeURIComponent(`author:${login}`)}`, { signal, cache: "no-store", headers: ghHeaders() })
      .then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
  ]) as [{ email?: string | null; html_url?: string; blog?: string | null } | null, { items?: { html_url?: string; repository?: { private?: boolean }; commit?: { author?: { email?: string } } }[] }];
  const pages: Page[] = [];
  if (user?.email) pages.push({ url: user.html_url ?? `https://github.com/${login}`, text: user.email, weight: 3 });
  for (const c of commits.items ?? []) {
    if (c.repository?.private !== false || !c.html_url || !c.commit?.author?.email) continue;
    pages.push({ url: c.html_url, text: c.commit.author.email, weight: 1 });
  }
  return { pages, blog: user?.blog || null };
}

/* A public https site only: no IPs, no localhost, no internal names. */
const publicSite = (raw: string | null | undefined) => {
  if (!raw) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    const h = u.hostname.toLowerCase();
    if (!/\.[a-z]{2,24}$/.test(h) || /^\d+(\.\d+){3}$/.test(h) || h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || u.port) return null;
    return `https://${h}/`;
  } catch { return null; }
};

/* The home page HTML, at most 300KB within 3s; mailto links and footers are where a public email usually sits. */
async function sitePage(url: string, signal: AbortSignal): Promise<Page[]> {
  const res = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(3000)]), redirect: "follow", cache: "no-store", headers: { "user-agent": UA, accept: "text/html" } });
  if (!res.ok || !res.body || !/html/i.test(res.headers.get("content-type") ?? "")) return [];
  const reader = res.body.getReader();
  let html = "", size = 0;
  const dec = new TextDecoder();
  while (size < 300_000) { const { done, value } = await reader.read(); if (done) break; size += value.length; html += dec.decode(value, { stream: true }); }
  void reader.cancel().catch(() => {});
  return [{ url, text: html, weight: 3 }];
}

/* One login for a name, only when GitHub has exactly one user by that name (so it is not someone else's). */
async function githubLoginFor(name: string, signal: AbortSignal): Promise<string | null> {
  const res = await fetch(`https://api.github.com/search/users?per_page=2&q=${encodeURIComponent(`${name} in:name`)}`, { signal, cache: "no-store", headers: ghHeaders() }).catch(() => null);
  if (!res?.ok) return null;
  const items = ((await res.json()) as { items?: { login: string }[] }).items ?? [];
  return items.length === 1 ? items[0].login : null;
}

const squash = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");

async function search(person: EmailPerson, signal: AbortSignal): Promise<PublicEmail[]> {
  const key = process.env.TAVILY_API_KEY;
  const name = person.names[0];
  const handles = [...(person.handles ?? [])];
  if (name && !handles.length && process.env.GITHUB_TOKEN) {
    const login = await githubLoginFor(name, signal);
    if (login) handles.push(login);
  }
  const logins = handles.filter((h) => /^[a-z\d][a-z\d-]{0,38}$/i.test(h)).slice(0, 2);
  const [web, gh] = await Promise.all([
    Promise.allSettled([
      ...(key && name ? [tavilyPages(`"${name}" email OR contact`, key, signal)] : []),
      ...(key && handles[0] ? [tavilyPages(`"${handles[0]}" email`, key, signal)] : []),
    ]).then((r) => r.flatMap((s) => (s.status === "fulfilled" ? s.value : []))),
    Promise.allSettled(logins.map((l) => githubPages(l, signal))).then((r) => r.flatMap((s) => (s.status === "fulfilled" ? [s.value] : []))),
  ]);
  /* Their own site: a result whose domain is their name or a handle, the GitHub profile's site, or a given domain. */
  /* A handle in the domain marks their site (sfbuilds.dev). A name alone only does when the domain is exactly the
     name (manglekuo.com), never a longer one that contains it (samfieldfoundation.org could be a namesake's charity). */
  const marks = handles.map(squash).filter((x) => x.length >= 4);
  const exact = name ? squash(name) : "";
  const own = new Set<string>();
  for (const p of web) {
    const h = sourceHost(p.url);
    const label = squash(h.split(".").slice(0, -1).join("").replace(/^www/, ""));
    if (marks.some((m) => squash(h).includes(m)) || (exact.length >= 5 && label === exact)) { const s = publicSite(h); if (s) own.add(s); }
  }
  for (const g of gh) { const s = publicSite(g.blog); if (s) own.add(s); }
  for (const d of person.domains ?? []) { const s = publicSite(d); if (s) own.add(s); }
  const sites = await Promise.allSettled([...own].slice(0, 2).map((u) => sitePage(u, signal)));
  const pages = [...web, ...gh.flatMap((g) => g.pages), ...sites.flatMap((s) => (s.status === "fulfilled" ? s.value : []))];
  const domains = [...(person.domains ?? []), ...[...own].map((u) => sourceHost(u))];
  return pickPublicEmails(pages, { ...person, handles, domains });
}

/* The cached, rate limited entry point. Never throws: no key, a timeout or an error all give []. */
export function findPublicEmail(person: EmailPerson, outer?: AbortSignal): Promise<PublicEmail[]> {
  if (process.env.SCAN_MODE !== "live" || !person.names.length && !person.handles?.length) return Promise.resolve([]);
  const k = JSON.stringify([person.names.map((n) => n.toLowerCase()), (person.handles ?? []).map((h) => h.toLowerCase()), person.domains ?? []]);
  const hit = cache.get(k);
  if (hit && Date.now() - hit.t < CACHE_MS) return hit.p;
  const now = Date.now();
  recent = recent.filter((t) => now - t < 60_000);
  if (recent.length >= PER_MIN) return Promise.resolve([]);
  recent.push(now);
  /* The search runs to its own 6s deadline even if one caller leaves, so the next caller can reuse it. */
  const signal = AbortSignal.timeout(MS);
  const p = search(person, signal).catch(() => [] as PublicEmail[]);
  const entry = { t: now, p };
  cache.set(k, entry);
  void p.then((r) => { if (!r.length && signal.aborted && cache.get(k) === entry) cache.delete(k); });
  if (!outer) return p;
  return Promise.race([p, new Promise<PublicEmail[]>((res) => outer.addEventListener("abort", () => res([]), { once: true }))]);
}
