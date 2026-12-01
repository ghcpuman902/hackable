/* What the checks actually found, one plain sentence each, written in code from the scan results so a card can lead
   with its evidence: what was found, where, and by which check (the link reruns the same lookup). Nothing here comes
   from a model, so nothing here can be invented. Pure, so it is tested. */
import type { Findings } from "./pattern-score";
import { sameUrl } from "./report-refs";
import { topicsOf, type Topic } from "./report-sources";
import { BROKER } from "./public-email";
import { groupMaybes, isPlatform, type MaybeGroup } from "./maybe-groups";

/* keys: the exact strings (an email, a site, a breach name) a card's own words would use for this fact.
   label: the link's name when url is the page or lookup that shows it; without one, url only picks the logo. */
/* email: the address the fact is about, when it is about one. own: false for an address on someone else's page. */
export type FoundFact = { topic: Topic; url: string; text: string; keys: string[]; label?: string; email?: string; own?: boolean };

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
      out.push({ topic: "stealer", url: lookup.url, label: "Hudson Rock", keys: [who, "Hudson Rock"].filter(Boolean), email: who.includes("@") ? who : undefined,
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
    if (names.length && lookup) out.push({ topic: "breach", url: lookup.url, label: lookup.label, keys: [asked(lookup.url), ...names], email: asked(lookup.url) || undefined,
      text: `${lookup.label} lists ${asked(lookup.url) || "your email"} in breaches at ${and(names)}.` });
  }
  const leaks = live("leakCheck");
  if (leaks?.hit) {
    const f = leaks.facts ?? {};
    const names = [...new Set((f.breaches ?? []).map((b) => b.name))].slice(0, 2);
    const lookup = (f.lookups ?? []).find((l) => isHttps(l.url));
    if (lookup) out.push({ topic: "breach", url: lookup.url, label: "LeakCheck", keys: [asked(lookup.url), ...names], email: asked(lookup.url) || undefined,
      text: `LeakCheck lists passwords for ${asked(lookup.url) || "your email"}${names.length ? ` in leaks from ${and(names)}` : ""}.` });
  }

  for (const p of (live("web")?.facts?.publicEmails ?? []).slice(0, 2)) {
    if (!isHttps(p.url)) continue;
    const commit = /github\.com\/[^/]+\/[^/]+\/commit\//.test(p.url);
    /* A page the identity rules do not tie to them is someone else's site: the card never names it. */
    const theirs = p.own !== false;
    out.push({ topic: commit ? "github" : "web", url: p.url, label: commit ? "Public GitHub commit" : theirs ? host(p.url) : "Public web page", keys: theirs && !commit ? [p.email, host(p.url)] : [p.email],
      own: theirs, email: p.email,
      text: commit ? (theirs ? `${p.email} is in a public commit on ${page(p.url).replace(/\/commit\/.*/, "")}.` : `${p.email} is in a public commit on GitHub.`) : theirs ? `${p.email} is listed on ${page(p.url)}.` : `${p.email} is listed on a public web page.` });
  }
  const gh = live("github");
  if (gh?.hit && (gh.facts?.emails ?? []).length) {
    const url = (gh.facts?.urls ?? []).find(isHttps);
    const repos = (gh.facts?.repos ?? []).slice(0, 2);
    if (url) out.push({ topic: "github", url, label: "GitHub", keys: [...gh.facts!.emails!, ...repos], email: gh.facts!.emails![0],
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

/* ---- The most serious finding, which drives the tip and the one step the report ends with ---- */

/* Worst first: a stealer log hands over live sessions, a leaked password opens other accounts, an address in commits
   or on a page draws phishing, a public profile only gives a scammer material. */
const RANK: Topic[] = ["stealer", "breach", "github", "web", "gravatar", "forum", "linkedin"];
const rankOf = (f: FoundFact) => { const i = RANK.indexOf(f.topic); return i < 0 ? RANK.length : i; };

export function topFact(facts: readonly FoundFact[]): FoundFact | null {
  return [...facts].sort((a, b) => rankOf(a) - rankOf(b))[0] ?? null;
}

const siteOf = (f: FoundFact) => host(f.url);

/* The one thing to do first for that finding, written in code from its own values. null when a public profile is all
   there is, so the report keeps the step its tip already gives. */
export function firstStep(f: FoundFact | null): string | null {
  if (!f) return null;
  switch (f.topic) {
    case "stealer": return "Sign out of every account you used on the infected device, then change those passwords from a clean device.";
    case "breach": return `Change the password you used with ${f.email ?? "that email"}, and give every site its own one in a password manager such as Bitwarden.`;
    case "github": return "Turn on GitHub's \"Keep my email addresses private\" and commit with the noreply address it gives you.";
    case "web": return f.own === false
      ? `Ask whoever runs the page that lists ${f.email ?? "your email"} to take it down.`
      : `Swap ${f.email ?? "your email"} on ${siteOf(f)} for a contact form.`;
    case "gravatar": return "Remove the linked accounts from your Gravatar profile, or hide the profile, at gravatar.com.";
    default: return null;
  }
}

/* Words that show a tip is about that kind of finding. */
export const TOPIC_WORDS: Partial<Record<Topic, RegExp>> = {
  stealer: /\b(stealer|infected|sessions?|Hudson Rock)\b/i,
  /* Not "leak": a tip about commits says the email "leaks" to bots without being about the breach. */
  breach: /\b(passwords?|breach(es)?)\b/i,
  github: /\b(commits?|GitHub)\b/i,
  gravatar: /\bGravatar\b/i,
};

/* A tip card for that finding, used when the written tip is about something less serious. No step: the report ends with it. */
export function tipFor(f: FoundFact): string | null {
  const e = f.email;
  switch (f.topic) {
    case "stealer": return `> [!TIP]\n> **Treat the infected device as unsafe.** Hudson Rock lists ${e ?? "you"} on an infected device, so anything saved in its browser may already be copied. Only a clean device is safe for changing those logins.`;
    case "breach": return `> [!TIP]\n> **Give every site its own password.** ${f.label ?? "A breach check"} lists ${e ?? "your email"} in old breaches, and bots try those passwords on your other accounts. A password used once is worth nothing anywhere else.`;
    case "github": return `> [!TIP]\n> **Keep your email out of your commits.** ${e ?? "Your email"} is in your public GitHub commits, where bots and fake recruiters copy it. The noreply address GitHub gives you keeps your real one private.`;
    default: return null;
  }
}

/* ---- An all clear, with what the scan did find ---- */

const PROFILE_OF: [key: keyof Findings, label: string][] = [["github", "GitHub"], ["linkedin", "LinkedIn"], ["forum", "Hacker News"], ["social", "Keybase"]];
const BREACH_SOURCES: [key: keyof Findings, label: string][] = [["hibpTest", "XposedOrNot"], ["leakCheck", "LeakCheck"], ["hudsonRock", "Hudson Rock"]];

/* profiles: the public profiles found, each with its page. clean: the breach and stealer log sources that answered and
   found nothing. unchecked: those that had nothing to look up. pages: web results tied to
   them by a handle or email. Real counts from the scan only. */
export type ClearFacts = { profiles: { label: string; url: string }[]; clean: string[]; unchecked: string[]; pages: number };

export function clearFacts(findings: Findings): ClearFacts {
  const profiles: { label: string; url: string }[] = [];
  for (const [k, label] of PROFILE_OF) {
    const r = findings[k];
    if (r?.source !== "live" || !(r.facts?.profiles?.length || (k === "github" && r.hit))) continue;
    const url = (r.facts?.urls ?? []).find((u) => isHttps(u) && !/\/commit\//.test(u));
    if (k === "social" && !(r.facts?.profiles ?? []).includes("Keybase")) continue;
    if (url) profiles.push({ label, url });
  }
  /* The X account among the confirmed web results (a profile, or one of its posts), as its profile page; safeAnyway names it too. */
  const xs = (findings.web?.facts?.urls ?? []).map((u) => u.match(/^https:\/\/(?:www\.)?(?:x|twitter)\.com\/(\w{1,15})(?=[/?#]|$)/i)?.[1]).filter((h): h is string => !!h && !/^(i|home|search|intent|share|hashtag)$/i.test(h));
  if (xs.length) profiles.push({ label: "X", url: `https://x.com/${xs[0]}` });
  const clean: string[] = [], unchecked: string[] = [];
  for (const [k, label] of BREACH_SOURCES) {
    const r = findings[k];
    if (r?.source === "live" && !r.hit) clean.push(label);
    else if (!r || r.source === "skipped") unchecked.push(label);
  }
  return { profiles, clean, unchecked, pages: findings.web?.source === "live" ? findings.web.facts?.results ?? 0 : 0 };
}

/* "Is this you?": pages that match the name alone, grouped into likely people (maybe-groups.ts). People search pages
   are never offered, and pages on the person's own sites (hosts the scan ties to them, or named after one of their
   repos) leave the list altogether. Links and public headline facts only; never a finding. */
export function maybeYou(findings: Findings): MaybeGroup[] {
  const pages = [...(findings.web?.facts?.maybe ?? []), ...(findings.linkedin?.facts?.maybe ?? [])].filter((p) => isHttps(p.url) && !BROKER.test(host(p.url)));
  const theirs = [
    ...(findings.web?.facts?.publicEmails ?? []).filter((p) => p.own !== false).map((p) => p.url),
    ...(findings.web?.facts?.webResults ?? []).map((r) => r.url),
    ...(findings.github?.facts?.urls ?? []),
    ...(findings.social?.facts?.gravatar?.accounts ?? []).map((a) => a.url ?? ""),
  ].map(host).filter((h) => h && !isPlatform(h));
  return groupMaybes(pages, { hosts: [...new Set(theirs)], repos: findings.github?.facts?.repos ?? [] });
}
