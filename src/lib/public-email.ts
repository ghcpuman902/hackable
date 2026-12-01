/* Public email finding, the pure part (no network, safe in the browser): pull addresses out of public page text,
   drop anything that is not a real, personal looking address, and keep only addresses that plausibly belong to the
   person searched, each with the public URL it was seen on. The search itself is in public-email-search.ts. */
/* own: the page is theirs (their own site, their GitHub profile or one of their commits), not a third party's page. */
export type PublicEmail = { email: string; url: string; own?: boolean };
export type EmailPerson = { names: string[]; handles?: string[]; domains?: string[] };

const EMAIL = /[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}/gi;
/* Image, script and style names that look like addresses (logo@2x.png). */
const FILE_TLD = /^(png|jpe?g|gif|webp|svg|avif|ico|css|js|mjs|json|xml|pdf|zip|mp4|webm|woff2?|ttf)$/i;
const PLACEHOLDER = /(^|\.)(example\.(com|org|net)|domain\.com|yourdomain\.[a-z]+|email\.com|test\.com|sentry\.io|sentry-next\.wixpress\.com|wixpress\.com|users\.noreply\.github\.com|noreply\.github\.com|localhost)$/i;
const ROBOT = /^(no-?reply|do-?not-?reply|donotreply|mailer-daemon|postmaster|bounce[s]?|notifications?|abuse|webmaster|privacy|legal|dmca|security|press|jobs|careers|sales|billing|support|help|admin|root|user|name|email|you|your\.?name|first\.?last|firstname\.?lastname|john\.?doe|jane\.?doe)$/i;

/* "name [at] site [dot] com" and "name(at)site(dot)com" are undone first; a mailto link is plain text already. */
export function deobfuscate(text: string) {
  return text
    .replace(/\s*[[({]\s*at\s*[\])}]\s*/gi, "@")
    .replace(/\s*[[({]\s*dot\s*[\])}]\s*/gi, ".")
    .replace(/&#64;|&commat;|%40/gi, "@");
}

export function extractEmails(text: string): string[] {
  const out = new Set<string>();
  for (const m of deobfuscate(text).matchAll(EMAIL)) out.add(m[0].toLowerCase().replace(/\.+$/, ""));
  return [...out];
}

/* Syntax and sense: lengths, labels, a real looking top level domain, no file names, placeholders or robot inboxes. */
export function validEmail(raw: string): boolean {
  const e = raw.trim().toLowerCase();
  if (e.length > 254) return false;
  const at = e.lastIndexOf("@");
  if (at < 1 || at !== e.indexOf("@")) return false;
  const local = e.slice(0, at), domain = e.slice(at + 1);
  if (local.length > 64 || /^\.|\.$|\.\./.test(local) || !/^[a-z0-9._%+-]+$/.test(local)) return false;
  const labels = domain.split(".");
  if (labels.length < 2 || labels.some((l) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l))) return false;
  const tld = labels.at(-1)!;
  if (!/^[a-z]{2,24}$/.test(tld) || FILE_TLD.test(tld)) return false;
  if (PLACEHOLDER.test(domain)) return false;
  if (ROBOT.test(local.replace(/\+.*$/, ""))) return false;
  return true;
}

const squash = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");

/* How the address ties to this person: it sits on one of their own domains; its local part is one of their
   handles (sfbuilds@, or sfbuilds+git@, never a longer name that merely contains it); or it holds their name (the full
   name, the surname with the first initial as in tcook, or the first name at a domain named after them). A name tie is
   the weakest: many people share a name. null: not theirs. */
export type EmailTie = "domain" | "handle" | "name";
export function tieOf(email: string, person: EmailPerson): EmailTie | null {
  const e = email.toLowerCase();
  const local = squash(e.slice(0, e.indexOf("@")).replace(/\+.*$/, ""));
  const domain = e.slice(e.indexOf("@") + 1);
  const host = squash(domain.split(".").slice(0, -1).join(""));
  if ((person.domains ?? []).some((d) => d && (domain === d.toLowerCase() || domain.endsWith("." + d.toLowerCase())))) return "domain";
  /* A handle that is just the name run together (samfield for Sam Field) says no more than the name does. */
  const nameKeys = new Set(person.names.map(squash));
  for (const h of person.handles ?? []) {
    const s = squash(h);
    if (nameKeys.has(s)) continue;
    if (s.length >= 4 && (local === s || host === s || (local.startsWith(s) && /^\d+$/.test(local.slice(s.length))))) return "handle";
  }
  for (const n of person.names) {
    const parts = n.toLowerCase().split(/\s+/).map(squash).filter((p) => p.length >= 2);
    if (!parts.length) continue;
    const full = parts.join(""), first = parts[0], last = parts.at(-1)!;
    if (full.length >= 5 && (local.includes(full) || host.includes(full))) return "name";
    if (parts.length >= 2 && last.length >= 3 && (local === first[0] + last || local === first + last[0] || local.includes(first + last) || local.includes(last + first))) return "name";
    if (parts.length >= 2 && first.length >= 3 && local.startsWith(first) && host.includes(last)) return "name";
  }
  return null;
}
export const belongsTo = (email: string, person: EmailPerson): boolean => tieOf(email, person) !== null;

/* People search and contact data sites list scraped addresses for everyone who shares a name, so an address seen
   only there is never taken as this person's. */
export const BROKER = /(^|\.)(contactout|rocketreach|zoominfo|apollo|signalhire|lusha|seamless|hunter|snov|clearbit|peopledatalabs|spokeo|whitepages|beenverified|192|truepeoplesearch|fastpeoplesearch|radaris|peekyou|thatsthem|nuwber|idcrawl|clustrmaps|anymailfinder|voilanorbert|getprospect|kaspr|adapt|leadiq|uplead|datanyze|contactlevel|salesintel|swordfish|aeroleads|emailsherlock|skrapp|findthatlead|prospeo|tomba|emailfinder|lead411|crunchbase|theorg|cognism)\.[a-z.]+$/i;

/* A page that names one of the handles: on a search result, that is what ties a name only address to this person
   rather than to a namesake. */
const mentionsHandle = (text: string, handles: readonly string[]) =>
  handles.some((h) => h.length >= 3 && new RegExp(`(?<![\\w-])@?${h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`, "i").test(text));

/* Every valid address that belongs to the person, once, with the URL of its strongest public source.
   weight: how direct the source is (their own site or profile 3, a search result 2, a commit 1). The strongest
   source ranks first, then how many pages show it, so twenty commits never outrank their own site.
   Pages on people search sites are skipped, and a name only tie on a search result needs the page to name a handle. */
export function pickPublicEmails(pages: { url: string; text: string; weight?: number }[], person: EmailPerson, max = 3): PublicEmail[] {
  const seen = new Map<string, { url: string; best: number; n: number }>();
  const domains = (person.domains ?? []).map((d) => d.toLowerCase()).filter(Boolean);
  const handleKeys = (person.handles ?? []).map(squash).filter((h) => h.length >= 3);
  /* Theirs: their own site, profile or commits; a page on one of their domains; or a profile page named after one of their handles (github.com/sfbuilds). */
  const firstPart = (url: string) => { try { return squash(new URL(url).pathname.split("/").filter(Boolean)[0] ?? ""); } catch { return ""; } };
  const ownPage = (url: string, w: number) => {
    /* A commit in someone else's repo is their own commit, but the repo (and its owner) is not theirs. */
    if (w === 1) return !handleKeys.length || !/github\.com\/[^/]+\/[^/]+\/commit\//.test(url) || handleKeys.includes(firstPart(url));
    if (w !== 2) return true;
    const h = sourceHost(url);
    if (domains.some((d) => h === d || h.endsWith("." + d))) return true;
    return handleKeys.includes(firstPart(url));
  };
  for (const p of pages) {
    if (!/^https:\/\//i.test(p.url)) continue;
    const w = p.weight ?? 2;
    if (BROKER.test(sourceHost(p.url))) continue;
    for (const e of extractEmails(p.text)) {
      if (!validEmail(e)) continue;
      const tie = tieOf(e, person);
      if (!tie) continue;
      /* A name only tie on a search result counts when the page also names one of their handles; with no handle
         known (a bare name search) it stands as before. Their own site, profile and commits (weight 3 and 1) need no more. */
      if (tie === "name" && w === 2 && (person.handles ?? []).length && !mentionsHandle(p.text, person.handles ?? [])) continue;
      const s = seen.get(e);
      if (!s) seen.set(e, { url: p.url, best: w, n: 1 });
      else { s.n++; if (w > s.best) { s.best = w; s.url = p.url; } }
    }
  }
  return [...seen].sort((a, b) => b[1].best - a[1].best || b[1].n - a[1].n).slice(0, max).map(([email, s]) => ({ email, url: s.url, own: ownPage(s.url, s.best) }));
}

export const sourceHost = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
