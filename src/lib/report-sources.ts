/* Source links for a live report, attached in code after the model writes (round 2, R1). Pure, no React.
   Every card (the bold summary, WARNING, CAUTION, TIP, NOTE) ends up with at least one link from what the checks
   actually found: GitHub profile, repo and commit pages, the Gravatar profile, LinkedIn and Tavily result pages, news
   articles behind a flag, or the page of the breach or stealer log service that answered. Nothing here makes up a URL:
   finding URLs are copied from the results, service links are the exact lookups each check made (Facts.lookups), and
   the fixed home pages below are only a fallback.
   The CAUTION card also links the first picked pattern on /patterns. The model's own footnotes are never relied on. */
import type { FlagHit } from "./flags";
import type { Signal } from "../data/pattern-catalogue";
import type { Findings } from "./pattern-score";
import { PATTERN_BY_SOURCE } from "./report-refs";

export type Topic = "github" | "gravatar" | "breach" | "stealer" | "linkedin" | "news" | "job" | "web" | "forum";
export type Evidence = { url: string; label: string; topic: Topic };
export type SourceResult = { title: string; url: string };
export type SourceGroup = { id: string; label: string; results: SourceResult[]; possible: SourceResult[] };
export const WEB_SOURCE_ID = "web";

/* The check services themselves: where a person can see the same breach or stealer log result. */
export const SERVICE_PAGES = {
  hibp: { url: "https://haveibeenpwned.com/", label: "Have I Been Pwned" },
  leakcheck: { url: "https://leakcheck.io/", label: "LeakCheck" },
  xposedornot: { url: "https://xposedornot.com/", label: "XposedOrNot" },
  hudsonrock: { url: "https://www.hudsonrock.com/", label: "Hudson Rock" },
} as const;

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const isHttps = (u: unknown): u is string => typeof u === "string" && /^https:\/\/[^\s<>()]+$/.test(u);
const webResults = (findings: Findings, key: "webResults" | "possibleWebResults"): SourceResult[] =>
  (findings.web?.facts?.[key] ?? []).map((r) => ({ title: r.title || host(r.url), url: r.url })).filter((r) => isHttps(r.url));

export function sourceGroupsFrom(findings: Findings): SourceGroup[] {
  const results = webResults(findings, "webResults");
  const possible = webResults(findings, "possibleWebResults");
  return results.length > 1 ? [{ id: WEB_SOURCE_ID, label: `Web: ${results.length} results`, results, possible }] : [];
}

function githubLabel(u: string): string {
  const path = (() => { try { return new URL(u).pathname.replace(/^\/|\/$/g, ""); } catch { return ""; } })();
  return path ? `GitHub ${path}` : "GitHub";
}

/* Every link the checks found, strongest first, one entry per URL. */
export function evidenceFrom(findings: Findings, flags: readonly FlagHit[] = []): Evidence[] {
  const out: Evidence[] = [];
  const push = (url: unknown, label: string, topic: Topic) => { if (isHttps(url) && !out.some((e) => e.url === url)) out.push({ url, label, topic }); };
  const live = (t: keyof Findings) => { const r = findings[t]; return r && r.source !== "skipped" && r.source !== "unavailable" ? r : undefined; };
  const gh = live("github");
  /* A by-name GitHub search ("possible profiles") may be a namesake, so only the person's own profile and repos count. */
  if (gh && (gh.hit || /^Found GitHub profile/i.test(gh.found))) for (const u of gh.facts?.urls ?? []) push(u, githubLabel(u), "github");
  for (const u of live("social")?.facts?.urls ?? []) push(u, /gravatar\.com/i.test(u) ? "Gravatar" : host(u), /gravatar\.com/i.test(u) ? "gravatar" : "forum");
  for (const u of live("forum")?.facts?.urls ?? []) push(u, host(u), "forum");
  for (const f of flags) {
    if (f.state !== "yes") continue;
    const topic: Topic = f.id === "in-the-news" ? "news" : f.id === "just-changed-jobs" ? "job" : "web";
    for (const u of f.urls ?? []) push(u, host(u), topic);
  }
  for (const u of live("linkedin")?.facts?.urls ?? []) push(u, "LinkedIn", "linkedin");
  /* Breach and stealer log services: the exact lookup the check made (Facts.lookups), so the link shows the same answer;
     the service's home page only when a check recorded no lookup. */
  const lookup = (t: keyof Findings, service: keyof typeof SERVICE_PAGES, topic: Topic) => {
    const home = SERVICE_PAGES[service];
    const own = (live(t)?.facts?.lookups ?? []).filter((l) => l.label === home.label);
    if (own.length) for (const l of own) push(l.url, own.length > 1 ? `${l.label}: ${decodeURIComponent(l.url.split(/[=/]/).pop() ?? "")}` : l.label, topic);
    else push(home.url, home.label, topic);
  };
  const stealer = live("hudsonRock");
  if (stealer?.hit) lookup("hudsonRock", "hudsonrock", "stealer");
  const hibp = live("hibpTest");
  if (hibp?.hit) {
    const checked = (hibp.facts?.checked ?? []).join(" ");
    const named = (hibp.facts?.breaches ?? []).length > 0;
    if (/HIBP|Have I Been Pwned/i.test(checked) && named) lookup("hibpTest", "hibp", "breach");
    if (/XposedOrNot/i.test(checked)) lookup("hibpTest", "xposedornot", "breach");
    if (/LeakCheck/i.test(checked)) lookup("hibpTest", "leakcheck", "breach");
  }
  if (live("leakCheck")?.hit) lookup("leakCheck", "leakcheck", "breach");
  /* A group opens the result sheet. One confirmed URL remains an ordinary link. */
  const group = sourceGroupsFrom(findings)[0];
  if (group) out.push({ url: `source-sheet:${group.id}`, label: group.label, topic: "web" });
  else {
    const [result] = webResults(findings, "webResults");
    if (result) push(result.url, result.title, "web");
  }
  return out;
}

/* Which topics a card's words are about. */
const TOPIC_WORDS: [Topic, RegExp][] = [
  ["github", /\b(github|commits?|repos?|repositor(y|ies)|code)\b/i],
  ["gravatar", /\bgravatar\b/i],
  ["stealer", /\b(stealer|infected|infostealer|malware|device|cookies?|session)\b/i],
  ["breach", /\b(breach(es|ed)?|leak(s|ed)?|passwords?|pwned|data dumps?)\b/i],
  ["linkedin", /\blinkedin\b/i],
  ["news", /\b(news|articles?|press)\b/i],
  ["job", /\b(new (job|role|position)|changed jobs?|recruit(er|ment)?)\b/i],
  ["forum", /\b(hacker news|keybase|forums?)\b/i],
  ["web", /\b(search(es)?|web|online|results?)\b/i],
];
export const topicsOf = (text: string): Topic[] => TOPIC_WORDS.filter(([, re]) => re.test(text)).map(([t]) => t);

/* The finding topics behind each scoring signal, so a CAUTION card links the finding that picked its pattern. */
export const SIGNAL_TOPIC: Partial<Record<Signal, Topic>> = {
  "public-commit-email": "github", "github-profile": "github", "breach-any": "breach", "breach-password": "breach",
  "breach-travel": "breach", "breach-marketplace": "breach", "stealer-log": "stealer", gravatar: "gravatar",
  "linkedin-presence": "linkedin", "news-mentions": "news", "job-change": "job", "dev-forum-activity": "forum",
  "crypto-activity": "breach", "phone-exposed": "breach", "address-exposed": "breach", "email-exposed": "breach",
  "startup-founder": "web",
};

export type PickedForCard = { id: string; name: string; signals: Signal[] };

const DEF = /^\[\^([^\]\s]+)\]:[ \t]*\[([^\]]+)\]\(([^)\s]+)\)[ \t]*$/;

/* Adds footnotes so every card has a finding link, and the CAUTION card links the first picked pattern. Pattern
   footnotes only ever sit on the CAUTION card, for its own pattern.
   md is cleaned report markdown (report-md.ts). Returns the markdown with the new footnote definitions appended. */
export function attachSources(md: string, evidence: readonly Evidence[], picks: readonly PickedForCard[] = []): string {
  if (!md.trim()) return md;
  const defs = new Map<string, { label: string; url: string }>();
  const body: string[] = [];
  for (const line of md.split("\n")) {
    const m = line.match(DEF);
    if (m) defs.set(m[1], { label: m[2], url: m[3] });
    else body.push(line);
  }
  const idFor = new Map<string, string>([...defs].map(([id, d]) => [d.url, id]));
  let n = 0;
  const ref = (url: string, label: string) => {
    let id = idFor.get(url);
    if (!id) {
      do id = `s${++n}`; while (defs.has(id));
      defs.set(id, { label, url });
      idFor.set(url, id);
    }
    return `[^${id}]`;
  };
  const evidenceUrls = new Set(evidence.map((e) => e.url));
  const first = picks[0];
  const chunks = body.join("\n").split(/\n\s*\n/).map((c) => c.trim()).filter(Boolean);
  let sawLead = false;
  /* A scam pattern's chip belongs to the CAUTION card about that scam and nowhere else: the model sometimes cites a
     second picked pattern's source under another card (the news phishing chip under a spam card), so every pattern
     footnote outside the CAUTION card, and any other pattern's inside it, is dropped here, whatever the model wrote. */
  const patternOf = (id: string) => {
    const url = defs.get(id)?.url ?? "";
    return PATTERN_BY_SOURCE.get(url)?.id ?? (url.startsWith("/patterns#") ? url.slice("/patterns#".length) : null);
  };
  const ownPatterns = (chunk: string, type: string | undefined) => {
    const cited = [...chunk.matchAll(/\[\^([^\]\s]+)\](?!:)/g)].map((m) => patternOf(m[1])).filter((p): p is string => !!p);
    const keep = type === "CAUTION" ? (first?.id ?? cited[0]) : null;
    return chunk.replace(/\[\^([^\]\s]+)\](?!:)/g, (m, id: string) => { const p = patternOf(id); return p && p !== keep ? "" : m; });
  };
  const out = chunks.map((raw) => {
    const card = /^>\s*\[!(\w+)\]/.exec(raw);
    const lead = !card && !sawLead && raw.startsWith("**");
    if (!card && !raw.startsWith("#")) sawLead = true;
    const type = card?.[1].toUpperCase();
    const chunk = raw.startsWith("#") ? raw : ownPatterns(raw, type);
    if (!card && !lead) return chunk;
    const markers = [...chunk.matchAll(/\[\^([^\]\s]+)\](?!:)/g)].map((m) => defs.get(m[1])?.url).filter(Boolean) as string[];
    const add: string[] = [];
    if (type === "CAUTION" && first) {
      const own = `/patterns#${first.id}`;
      if (!markers.includes(own)) add.push(ref(own, first.name));
    }
    if (!markers.some((u) => evidenceUrls.has(u)) && evidence.length) {
      const text = chunk.replace(/\[\^[^\]\s]+\]/g, "");
      const want = type === "CAUTION" && first
        ? [...new Set(first.signals.map((s) => SIGNAL_TOPIC[s]).filter((t): t is Topic => !!t)), ...topicsOf(text)]
        : topicsOf(text);
      /* The tip is advice: it gets a finding link only when its own words name that finding. */
      const e = want.map((t) => evidence.find((x) => x.topic === t)).find(Boolean) ?? (type === "TIP" ? undefined : evidence[0]);
      if (e) add.push(ref(e.url, e.label));
    }
    return add.length ? chunk + add.join("") : chunk;
  });
  const used = new Set(out.flatMap((c) => [...c.matchAll(/\[\^([^\]\s]+)\](?!:)/g)].map((m) => m[1])));
  const defLines = [...defs].filter(([id]) => used.has(id)).map(([id, d]) => `[^${id}]: [${d.label}](${d.url})`);
  return out.join("\n\n") + (defLines.length ? "\n\n" + defLines.join("\n") : "");
}
