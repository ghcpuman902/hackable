/* What the checks actually found, one plain sentence each, written in code from the scan results so a card can lead
   with its evidence: what was found, where, and by which check (the link reruns the same lookup). Nothing here comes
   from a model, so nothing here can be invented. Pure, so it is tested. */
import type { Findings } from "./pattern-score";
import { sameUrl } from "./report-refs";
import { topicsOf, type Topic } from "./report-sources";

/* keys: the exact strings (an email, a site, a breach name) a card's own words would use for this fact.
   label: the link's name when url is the page or lookup that shows it; without one, url only picks the logo. */
export type FoundFact = { topic: Topic; url: string; text: string; keys: string[]; label?: string };

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const page = (u: string) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, "") + x.pathname).replace(/\/$/, ""); } catch { return u; } };
const isHttps = (u: unknown): u is string => typeof u === "string" && /^https:\/\/[^\s<>()]+$/.test(u);
const and = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const monthYear = (iso: string) => { const m = /^(\d{4})-(\d{2})/.exec(iso); return m && +m[2] >= 1 && +m[2] <= 12 ? `${MONTHS[+m[2] - 1]} ${m[1]}` : null; };
/* The email or username a lookup URL asked about (the last query value or path part). */
const asked = (u: string) => { try { const x = new URL(u); const v = [...x.searchParams.values()].at(-1) ?? x.pathname.split("/").filter(Boolean).at(-1) ?? ""; return decodeURIComponent(v); } catch { return ""; } };

export function foundFacts(findings: Findings): FoundFact[] {
  const out: FoundFact[] = [];
  const live = (k: keyof Findings) => (findings[k]?.source === "live" ? findings[k] : undefined);

  const stealer = live("hudsonRock");
  if (stealer?.hit) {
    const f = stealer.facts ?? {};
    const lookup = (f.lookups ?? []).find((l) => l.label === "Hudson Rock" && isHttps(l.url));
    const dates = (f.devices ?? []).filter((d) => /^\d{4}-\d{2}/.test(d)).sort();
    const last = dates.length ? monthYear(dates[dates.length - 1]) : null;
    if ((f.devices ?? []).length && lookup) {
      const who = asked(lookup.url);
      out.push({ topic: "stealer", url: lookup.url, label: "Hudson Rock", keys: [who, "Hudson Rock"].filter(Boolean),
        text: `Hudson Rock lists ${plural(f.devices!.length, "infected device")} for ${who || "you"}${last ? `, last seen ${last}` : ""}.` });
    } else if ((f.stealerLists ?? []).length) {
      const hibp = (f.lookups ?? []).find((l) => l.label === "Have I Been Pwned" && isHttps(l.url));
      if (hibp) out.push({ topic: "stealer", url: hibp.url, label: "Have I Been Pwned", keys: [asked(hibp.url), ...f.stealerLists!],
        text: `Have I Been Pwned lists ${asked(hibp.url) || "your email"} in a stealer log list: ${and(f.stealerLists!.slice(0, 2))}.` });
    }
  }

  const breach = live("hibpTest");
  if (breach?.hit) {
    const f = breach.facts ?? {};
    const names = [...new Set((f.breaches ?? []).map((b) => b.name))].slice(0, 3);
    const lookup = (f.lookups ?? []).find((l) => isHttps(l.url));
    if (names.length && lookup) out.push({ topic: "breach", url: lookup.url, label: lookup.label, keys: [asked(lookup.url), ...names],
      text: `${lookup.label} lists ${asked(lookup.url) || "your email"} in breaches at ${and(names)}.` });
  }
  const leaks = live("leakCheck");
  if (leaks?.hit) {
    const f = leaks.facts ?? {};
    const names = [...new Set((f.breaches ?? []).map((b) => b.name))].slice(0, 2);
    const lookup = (f.lookups ?? []).find((l) => isHttps(l.url));
    if (lookup) out.push({ topic: "breach", url: lookup.url, label: "LeakCheck", keys: [asked(lookup.url), ...names],
      text: `LeakCheck lists passwords for ${asked(lookup.url) || "your email"}${names.length ? ` in leaks from ${and(names)}` : ""}.` });
  }

  for (const p of (live("web")?.facts?.publicEmails ?? []).slice(0, 2)) {
    if (!isHttps(p.url)) continue;
    const commit = /github\.com\/[^/]+\/[^/]+\/commit\//.test(p.url);
    out.push({ topic: commit ? "github" : "web", url: p.url, label: commit ? "Public GitHub commit" : host(p.url), keys: [p.email, host(p.url)],
      text: commit ? `${p.email} is in a public commit on ${page(p.url).replace(/\/commit\/.*/, "")}.` : `${p.email} is listed on ${page(p.url)}.` });
  }
  const gh = live("github");
  if (gh?.hit && (gh.facts?.emails ?? []).length) {
    const url = (gh.facts?.urls ?? []).find(isHttps);
    const repos = (gh.facts?.repos ?? []).slice(0, 2);
    if (url) out.push({ topic: "github", url, label: "GitHub", keys: [...gh.facts!.emails!, ...repos],
      text: `${and(gh.facts!.emails!.slice(0, 2))} ${gh.facts!.emails!.length > 1 ? "are" : "is"} in public GitHub commits${repos.length ? ` in ${and(repos)}` : ""}.` });
  }

  const g = live("social")?.facts?.gravatar;
  if (g?.url && isHttps(g.url)) {
    const linked = g.accounts.map((a) => a.label).slice(0, 3);
    out.push({ topic: "gravatar", url: g.url, label: "Gravatar profile", keys: ["Gravatar", ...linked],
      text: `Your Gravatar profile is public${linked.length ? ` and links to your ${and(linked)} account${linked.length > 1 ? "s" : ""}` : ""}.` });
  }
  const li = (live("linkedin")?.facts?.urls ?? []).find(isHttps);
  if (li) out.push({ topic: "linkedin", url: li, label: "LinkedIn", keys: ["LinkedIn"], text: "A LinkedIn profile for you shows up in web search." });
  const forum = live("forum");
  if (forum?.hit && forum.facts?.username && (forum.facts.profiles ?? []).length) {
    const url = (forum.facts.urls ?? []).find(isHttps);
    if (url) out.push({ topic: "forum", url, label: forum.facts.profiles![0], keys: [forum.facts.username, ...forum.facts.profiles!],
      text: `The username ${forum.facts.username} also has profiles on ${and(forum.facts.profiles!)}.` });
  }
  return out;
}

/* The one fact a card leads with: the fact whose emails, sites or names the card's own words use most (strongest), then the
   fact behind one of the card's links, then a fact on a topic the card talks about. None when nothing fits. */
export function foundFor(text: string, sourceUrls: readonly string[], facts: readonly FoundFact[]): FoundFact | null {
  const lower = text.toLowerCase();
  const topics = topicsOf(text);
  let best: FoundFact | null = null;
  let top = 0;
  for (const f of facts) {
    const score = 4 * f.keys.filter((k) => k.length > 2 && lower.includes(k.toLowerCase())).length
      + (sourceUrls.some((u) => sameUrl(u, f.url)) ? 2 : 0) + (topics.includes(f.topic) ? 1 : 0);
    if (score > top) { best = f; top = score; }
  }
  return best;
}
