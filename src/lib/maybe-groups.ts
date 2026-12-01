/* "Is this you?": results that match the name alone, grouped into the likely distinct people behind them, the way a
   person reading the list would. Pure and deterministic, no model, so no link or fact can be invented.
   The server keeps only a few public headline facts per page (role, organisation, place, the handle in its address and
   the sites it links to) and a short snippet for the hover preview, scrubbed of emails, numbers and addresses. None of it ever reaches a card or a model. */

/* One name only result as the page may hold it: its address and a few public facts read from its title and snippet. */
export type MaybePage = { url: string; title?: string; snippet?: string; handle?: string; role?: string; org?: string; place?: string; died?: string; links?: string[] };
/* One likely person: a label built only from those facts, and their pages with each page's cleaned title (or its host). */
export type MaybeGroup = { label: string; urls: string[]; titles: string[]; snippets?: string[] };

const squash = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };
const PLATFORM = /(^|\.)(linkedin|x|twitter|facebook|instagram|youtube|github|gitlab|medium|substack|tiktok|threads|bsky|reddit|wikipedia|vimeo|behance|dribbble|crunchbase|google|apple|amazon)\.[a-z.]+$/i;
export const isPlatform = (host: string) => PLATFORM.test(host);
const PLATFORM_WORDS = /^(linkedin|x|twitter|instagram|facebook|youtube|github|medium|substack|tiktok|wikipedia|profile|home|about|official site|blog)$/i;

const ROLE = /\b(unionist|activist|politician|zoologist|biologist|footballer|engineer|designer|developer|founder|co-?founder|ceo|cto|coo|cfo|director|manager|consultant|accountant|partner|lead|head of|analyst|scientist|researcher|professor|lecturer|student|writer|author|journalist|editor|artist|photographer|coach|counsell?or|therapist|architect|adviser|advisor|investor|teacher|lawyer|solicitor|barrister|doctor|nurse|officer|president|owner|chair|producer|musician|actor|footballer|player|vp|vice president|specialist|recruiter|marketer|strategist)\b/i;
/* Places a headline or snippet names; a small list so a stray capitalised word is never taken for a town. */
const PLACES = ["London", "Manchester", "Birmingham", "Bristol", "Leeds", "Liverpool", "Glasgow", "Edinburgh", "Cardiff", "Belfast", "Cambridge", "Oxford", "Brighton", "Newcastle", "Sheffield", "Nottingham", "Dublin", "Paris", "Berlin", "Amsterdam", "Lisbon", "Barcelona", "Madrid", "Stockholm", "Zurich", "New York", "San Francisco", "Los Angeles", "Seattle", "Boston", "Chicago", "Austin", "Toronto", "Vancouver", "Sydney", "Melbourne", "Singapore", "Dubai", "Tokyo", "Istanbul", "Izmir", "Sofia", "Pittsburgh", "Denver", "Atlanta"];
const PLACE = new RegExp(`\\b(${PLACES.map((p) => p.replace(/ /g, "\\s+")).join("|")})\\b`, "i");
const tidyPart = (s: string) => s.replace(/\s+/g, " ").replace(/^[\s,.;:]+|[\s,.;:]+$/g, "").trim();
const short = (s: string, n = 52) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") : s);

/* The handle in a profile address (x.com/sfbuilds, linkedin.com/in/sam-field-7a1b), or none. */
export function handleOf(url: string): string | undefined {
  let u: URL;
  try { u = new URL(url); } catch { return undefined; }
  const h = u.hostname.replace(/^www\./, "").toLowerCase();
  const parts = u.pathname.split("/").filter(Boolean);
  if (/(^|\.)linkedin\.com$/.test(h)) return parts[0] === "in" && parts[1] ? decodeURIComponent(parts[1]).toLowerCase() : undefined;
  if (/(^|\.)(x|twitter|instagram|github|tiktok|threads|medium|substack|behance|dribbble)\.(com|net|net)$/.test(h) || /(^|\.)youtube\.com$/.test(h)) {
    const p = (parts[0] ?? "").replace(/^@/, "");
    return p && !/^(i|in|home|search|explore|status|watch|channel|c|p|reel|hashtag|intent|share|login)$/i.test(p) ? p.toLowerCase() : undefined;
  }
  return undefined;
}

/* The sites a snippet names (fieldnotesbook.example in a bio), never the page's own. */
export function linksIn(text: string, self = ""): string[] {
  const hosts = (text.match(/\b(?:https?:\/\/)?(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,24}\b/gi) ?? [])
    .filter((x) => !/^\d|\.(png|jpe?g|gif|svg|md|js|ts|html?)$/i.test(x))
    .map((x) => hostOf(/^https?:/i.test(x) ? x : `https://${x}`));
  return [...new Set(hosts.filter((h) => h && h.includes(".") && h !== self))].slice(0, 6);
}

const SITE_WORDS = /^(linkedin|wikipedia|x|twitter|instagram|facebook|youtube|github|medium|substack|tiktok|threads|reddit|grokipedia|britannica|encyclopedia\.com|encyclopedia britannica|imdb|crunchbase)$/i;
/* A search result's title made fit for a pill: no email, phone number or address in it, no trailing site name (the
   icon already shows the site), and the title's own separators shown as a middle dot rather than a dash.
   Empty when the title is only the host or nothing is left. */
export function cleanTitle(raw: string | undefined, url: string): string {
  const host = hostOf(url);
  let t = (raw ?? "")
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "")
    .replace(/\bhttps?:\/\/\S+/gi, "")
    .replace(/\b(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,24}\b(?:\/\S*)?/gi, (m) => (SITE_WORDS.test(m) ? m : ""))
    .replace(/\+?\d[\d\s().-]{7,}\d/g, "")
    .replace(/\s+/g, " ").trim();
  /* A part left with only joining words once an email or number is gone ("Contact or") says nothing, so it goes. */
  const parts = t.split(/\s+[-–—|·•/]\s+|\s*\|\s*|\s+[–—]\s*/)
    .map((p) => p.replace(/^[\s,.;:–—-]+|[\s,.;:–—-]+$/g, "").replace(/(?:\s+(?:or|and|at|on|via|to|for|by))+$/i, "").trim())
    .filter((p) => p && !/^(?:contact|email|call|phone|tel|or|and|at|on|via|to|for|by)(?:\s+(?:contact|email|call|phone|tel|or|and|at|on|via|to|for|by|me|us))*$/i.test(p));
  const label = squash(host.split(".").slice(0, -1).join(""));
  const isSite = (p: string) => SITE_WORDS.test(p) || (squash(p).length >= 3 && (label.includes(squash(p)) || (label.length >= 5 && squash(p).includes(label))));
  while (parts.length > 1 && isSite(parts[parts.length - 1])) parts.pop();
  while (parts.length > 1 && isSite(parts[0])) parts.shift();
  t = parts.join(" · ");
  return t && squash(t) !== squash(host) && !(parts.length === 1 && isSite(parts[0]) && SITE_WORDS.test(parts[0])) ? t : "";
}
/* Text with every email, web address, bare domain and phone number taken out, for anything shown from a search result. */
export function scrub(raw: string | undefined): string {
  return (raw ?? "")
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "")
    .replace(/\bhttps?:\/\/\S+/gi, "")
    .replace(/\b(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,24}\b(?:\/\S*)?/gi, "")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, "")
    .replace(/\s+([,.;:])/g, "$1").replace(/\s+/g, " ").trim();
}
/* A preview's snippet: scrubbed, cut to about 220 characters at a word. */
export function snippetOf(raw: string | undefined, max = 220): string {
  const t = scrub(raw).replace(/(^|\s)[#*>_`]+(?=\s)/g, " ").replace(/^[\s.,;:·|-]+/, "").replace(/\.{3,}|…/g, " ").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return t.slice(0, max + 1).replace(/\s+\S*$/, "").replace(/[\s,;:·]+$/, "") + "…";
}
/* A title that is only a person's name ("Tom Mann", "Daniel Hollick"): one part, a few capitalised words, one of them a
   searched surname. It says nothing the search did not, so the pill names the site instead. */
export function nameOnly(title: string, names: readonly string[]): boolean {
  if (!title || /\s·\s/.test(title)) return false;
  const words = title.split(/\s+/);
  if (words.length > 4 || !words.every((w) => /^[A-Z][\w.'’-]*$/u.test(w))) return false;
  const keys = names.map(squash);
  const surnames = names.map((n) => squash(n.trim().split(/\s+/).pop() ?? "")).filter((x) => x.length >= 2);
  return keys.includes(squash(title)) || words.some((w) => surnames.includes(squash(w)));
}
/* A pill's text: the title cut to about 40 characters at a word, with an ellipsis. */
export function pillText(title: string, max = 40): string {
  if (title.length <= max) return title;
  const cut = title.slice(0, max + 1).replace(/\s+\S*$/, "").replace(/[\s·,;:]+$/, "");
  return (cut.length >= max / 2 ? cut : title.slice(0, max).trim()) + "…";
}

/* What a result's title and snippet say about who it is: role, organisation and place, the sites it names, and a year of
   death for a historical figure. names: the searched name, which is never itself a fact. Emails and numbers are never kept. */
export function maybePage(r: { url: string; title?: string; content?: string }, names: readonly string[]): MaybePage {
  const nameKeys = names.map(squash).filter(Boolean);
  const noMail = (x: string) => x.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "");
  const title = noMail(r.title ?? "");
  const content = noMail(r.content ?? "").replace(/\+?\d[\d\s()-]{7,}\d/g, "").slice(0, 800);
  const parts = title.split(/\s+[-–—|·•:]\s+|\s*\|\s*/).map(tidyPart)
    .filter((p) => p && !nameKeys.includes(squash(p)) && !PLATFORM_WORDS.test(p) && !/linkedin|twitter|instagram|facebook|wikipedia|encyclopedia|britannica|grokipedia/i.test(p) && /[a-z]/i.test(p) && !/^[-\d\s]+$/.test(p));
  const hasName = (x: string) => nameKeys.some((n) => squash(x).includes(n));
  const roleAt = (x: string) => {
    for (const sep of [/\s+at\s+/i, /\s*@\s*/, /\s+for\s+/i]) {
      const m = x.match(new RegExp(`^(.{3,60}?)${sep.source}(.{2,60})$`, "i"));
      if (m && ROLE.test(m[1]) && !hasName(m[1])) return { role: m[1], org: m[2].replace(/^the\s+/i, "").split(/,|\s+(?:with|who|where|which|since)\s/i)[0] };
    }
    return undefined;
  };
  let role: string | undefined, org: string | undefined, bare: string | undefined;
  /* A LinkedIn style snippet: Headline: Insurance Consultant @CRS, Location: Northampton, England. */
  const headline = content.match(/\bHeadline:\s*([^\n]{3,100})/i)?.[1];
  if (headline) {
    const h = roleAt(tidyPart(headline));
    if (h) ({ role, org } = h);
    else if (ROLE.test(headline)) role = tidyPart(headline);
  }
  /* Bare title parts count as an organisation only beside a role (Sam Field - Owner - Field Plumbing); on their own they
     are as likely a page name ("Story", "About us"). */
  for (const p of parts) {
    const at = roleAt(p);
    if (at) { role ??= at.role; org ??= at.org; continue; }
    if (!role && ROLE.test(p) && !hasName(p) && p.split(" ").length <= 7) { role = p; continue; }
    if (!bare && /^[A-Z0-9&]/.test(p) && p.split(" ").length <= 5 && !PLACE.test(p)) bare = p;
  }
  /* "Sam Field is a product designer at Acme." */
  if (!role) {
    const name = names.find((n) => content.toLowerCase().includes(n.toLowerCase()));
    const said = name && content.match(new RegExp(`${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+(?:is|was)\\s+(?:an?|the)?\\s*([^.;\\n]{3,120})`, "i"))?.[1];
    const at = said ? [said.split(",")[0], said].map((x) => roleAt(x.replace(/\s+(?:since|from|in)\s.*$/i, ""))).find(Boolean) : undefined;
    if (at) { role = at.role; org = at.org; }
    else if (said && ROLE.test(said) && !hasName(said) && said.split(" ").length <= 6) role = said;
  }
  if (!org && role && bare) org = bare;
  const located = content.match(/\bLocation:\s*([A-Za-z][A-Za-z .'-]{1,30})(?:,|\n|$)/)?.[1];
  /* A place from a Location field, a title, or "based in"; a town merely named in a biography is not where they are. */
  const based = content.match(/\b(?:based in|lives in|living in)\s+([A-Z][\w ]{2,30})/)?.[1]?.match(PLACE)?.[1] ?? content.match(new RegExp(`${PLACE.source.slice(0, -3)})[- ]based\\b`, "i"))?.[1];
  const place = located?.trim() ?? title.match(new RegExp(`${PLACE.source}(?!\\s+(?:United|City|Town|Wednesday|Rovers|Athletic|FC))`, "i"))?.[1] ?? based;
  const died = (content.match(/\((?:c\.\s*)?1[5-9]\d\d\s*[–-]\s*(1[5-9]\d\d|20[0-2]\d)\)/) ?? content.match(/\b(?:died|death)\b[^.]{0,40}?\b(1[5-9]\d\d|20[0-2]\d)\b/i))?.[1];
  const links = linksIn(content, hostOf(r.url));
  /* A handle that is only the name run together (andrew-hart-1a2b3c) says nothing about which person it is. */
  const raw = handleOf(r.url);
  const core = raw ? squash(raw.replace(/-[0-9a-z]{5,}$/i, "").replace(/\d+$/, "")) : "";
  const handle = raw && core.length >= 4 && !nameKeys.includes(core) ? raw : undefined;
  const clean = cleanTitle(r.title, r.url);
  const snippet = snippetOf(r.content);
  return {
    url: r.url,
    ...(clean && !nameOnly(clean, names) ? { title: clean } : {}),
    ...(snippet ? { snippet } : {}),
    ...(handle ? { handle } : {}),
    ...(role ? { role: short(tidyPart(role)) } : {}),
    ...(org && squash(org) !== squash(role ?? "") ? { org: short(tidyPart(org)) } : {}),
    ...(place ? { place: place.replace(/\s+/g, " ") } : {}),
    ...(died ? { died } : {}),
    ...(links.length ? { links } : {}),
  };
}

/* The person's own pages: hosts the scan already ties to them, and their GitHub repo names (fieldnotes.example for a repo
   called fieldnotes). A name only result on one of these is theirs, so it leaves "Is this you?" altogether. */
export type Own = { hosts: readonly string[]; repos: readonly string[] };
export function isOwn(url: string, own: Own): boolean {
  const h = hostOf(url);
  if (!h || isPlatform(h)) return false;
  if (own.hosts.some((o) => o && (h === o || h.endsWith("." + o)))) return true;
  const label = squash(h.split(".").slice(0, -1).join(""));
  return label.length >= 5 && own.repos.some((r) => squash(r.split("/").pop() ?? "") === label);
}

const LABEL_OF: [RegExp, string][] = [[/linkedin\.com$/, "LinkedIn"], [/wikipedia\.org$/, "Wikipedia"], [/youtube\.com$/, "YouTube"], [/(^|\.)(x|twitter)\.com$/, "X"],
  [/instagram\.com$/, "Instagram"], [/facebook\.com$/, "Facebook"], [/github\.com$/, "GitHub"], [/medium\.com$/, "Medium"], [/substack\.com$/, "Substack"]];
export const siteLabel = (u: string) => LABEL_OF.find(([re]) => re.test(hostOf(u)))?.[1] ?? "Web page";

const most = (xs: (string | undefined)[]) => {
  const n = new Map<string, number>();
  for (const x of xs) if (x) n.set(x, (n.get(x) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0];
};
const andList = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/* Short labels: the role cut to its first few words, and no employer ("Vice President, Knoxville" rather than
   "Vice President of Sales and Marketing at Moorings Park Communities"). Set false for the full role and employer. */
export const SHORT_LABELS = true;
/* "of" cuts only after two words or more, so "Head of Finance" stays whole while "Vice President of Sales" loses its tail. */
export const shortRole = (role: string) => {
  const head = role.split(/,|\s+(?:for|and|at|in|with|&)\s+/i)[0];
  const [before, ...rest] = head.split(/\s+of\s+/i);
  return (rest.length && before.split(/\s+/).length >= 2 ? before : head).split(/\s+/).slice(0, 4).join(" ");
};

/* Groups the pages into likely people. Two pages are one person when they share a handle that is more than the name run
   together, sit on the same small site, one links to the other's site or handle, or both name the same organisation.
   A place alone never joins two pages: many namesakes live in London. Biggest group first. */
/* A page's title as kept by the server, cleaned again (an older saved report may hold a raw one). With no title, or one
   that was only the name, the site's name, with the page's role or place when it has one: "LinkedIn · Vice President". */
const SITE_NAME: [RegExp, string][] = [[/(^|\.)wikipedia\.org$/, "Wikipedia"], [/(^|\.)linkedin\.com$/, "LinkedIn"], [/(^|\.)youtube\.com$/, "YouTube"], [/(^|\.)(x|twitter)\.com$/, "X"],
  [/(^|\.)instagram\.com$/, "Instagram"], [/(^|\.)facebook\.com$/, "Facebook"], [/(^|\.)github\.com$/, "GitHub"], [/(^|\.)medium\.com$/, "Medium"], [/(^|\.)substack\.com$/, "Substack"],
  [/(^|\.)tiktok\.com$/, "TikTok"], [/(^|\.)reddit\.com$/, "Reddit"], [/(^|\.)imdb\.com$/, "IMDb"], [/(^|\.)crunchbase\.com$/, "Crunchbase"], [/(^|\.)britannica\.com$/, "Britannica"],
  [/(^|\.)encyclopedia\.com$/, "Encyclopedia.com"], [/(^|\.)grokipedia\.com$/, "Grokipedia"]];
export const siteName = (u: string) => SITE_NAME.find(([re]) => re.test(hostOf(u)))?.[1] ?? hostOf(u);
export const titleOf = (p: MaybePage) => {
  const t = cleanTitle(p.title, p.url);
  if (t) return t;
  const what = scrub(p.role ? shortRole(p.role) : p.place ?? "");
  return what ? `${siteName(p.url)} · ${what}` : siteName(p.url);
};

export function groupMaybes(pages: readonly MaybePage[], own: Own = { hosts: [], repos: [] }): MaybeGroup[] {
  const seen = new Set<string>();
  const list = pages.filter((p) => /^https:\/\//.test(p.url) && !isOwn(p.url, own) && !seen.has(p.url) && seen.add(p.url));
  const telling = (h?: string) => (h ? squash(h) : undefined);
  /* A page whose address names another page's small site (a links page at /dan-field-making-things for makingthings.example).
     Short site names (daniel.example) are left out: a first name in a profile address is no link. */
  const named = (x: MaybePage, hy: string) => {
    const label = squash(hy.split(".").slice(0, -1).join(""));
    let path = "";
    try { path = squash(new URL(x.url).pathname); } catch { /* not a url */ }
    return !isPlatform(hy) && label.length >= 8 && path.includes(label);
  };
  const parent = list.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const join = (a: number, b: number) => { parent[find(a)] = find(b); };
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    const ha = hostOf(a.url), hb = hostOf(b.url);
    const ta = telling(a.handle), tb = telling(b.handle);
    const sameHandle = !!ta && ta === tb;
    const sameSite = ha === hb && !isPlatform(ha);
    const linked = (x: MaybePage, y: MaybePage, hy: string, ty?: string) => (!isPlatform(hy) && (x.links ?? []).includes(hy)) || (!!ty && (x.links ?? []).some((l) => squash(l).includes(ty)));
    const sameOrg = !!a.org && !!b.org && squash(a.org).length >= 3 && squash(a.org) === squash(b.org);
    const sameDeath = !!a.died && a.died === b.died;
    if (sameHandle || sameSite || linked(a, b, hb, tb) || linked(b, a, ha, ta) || named(a, hb) || named(b, ha) || sameOrg || sameDeath) join(i, j);
  }
  const groups = new Map<number, MaybePage[]>();
  list.forEach((p, i) => groups.set(find(i), [...(groups.get(find(i)) ?? []), p]));
  /* A lone page with nothing to say who it is joins the other lone pages in one last row, never a row per page. */
  const bare = (ps: MaybePage[]) => ps.length === 1 && !ps[0].role && !ps[0].org && !ps[0].place && !ps[0].died;
  const all = [...groups.values()];
  const loose = all.filter(bare).flat();
  const people = all.filter((ps) => !bare(ps)).sort((a, b) => b.length - a.length);
  const rows = people.map((ps) => {
    const role = most(ps.map((p) => p.role)), org = most(ps.map((p) => p.org)), place = most(ps.map((p) => p.place)), died = most(ps.map((p) => p.died));
    const who = (SHORT_LABELS ? (role ? shortRole(role) : undefined) : role && org ? `${role} at ${org}` : role ?? org) ?? (died ? `Died ${died}` : undefined);
    const sites = [...new Set(ps.map((p) => siteLabel(p.url)))].filter((s) => s !== "Web page");
    const base = who ? [who, place].filter(Boolean).join(", ") : place ? `Someone in ${place}` : sites.length ? andList(sites) : "Linked pages";
    return { label: `${base.charAt(0).toUpperCase()}${base.slice(1)}: ${ps.length} page${ps.length === 1 ? "" : "s"}`, urls: ps.map((p) => p.url), titles: ps.map(titleOf), snippets: ps.map((p) => snippetOf(p.snippet)) };
  });
  if (loose.length) rows.push({ label: people.length ? `Other pages: ${loose.length} page${loose.length === 1 ? "" : "s"}` : `Nothing on ${loose.length === 1 ? "this page" : "these pages"} says who it is: ${loose.length} page${loose.length === 1 ? "" : "s"}`, urls: loose.map((p) => p.url), titles: loose.map(titleOf), snippets: loose.map((p) => snippetOf(p.snippet)) });
  return rows;
}
