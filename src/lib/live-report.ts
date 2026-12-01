/* The live report pipeline (server only): findings, signals, classifier, deterministic picks, the written report,
   then the source links attached in code. */
import type { LanguageModel } from "ai";
import { classifyProfile } from "./classify";
import type { FlagHit, SelfFlagId } from "./flags";
import { describePick, pickPatterns, SELF_TRAITS, signalsFrom, withTraitSignals, type Classification, type Findings } from "./pattern-score";
import { PATTERNS, type PatternId } from "./patterns";
import { generateReportMarkdown, picksWhitelist } from "./reason";
import { formatFindingsDetailed, type Formatted } from "./format-findings";
import type { Finding } from "./findings";
import { cleanReportMarkdown } from "./report-md";
import { attachSources, evidenceFrom } from "./report-sources";
import { guardReport } from "./report-guard";
import { foundFacts, topFact } from "./found-facts";
import type { Trait } from "../data/pattern-catalogue";

export type LiveRaw = { query?: unknown; findings?: Findings; pivots?: unknown; flags?: FlagHit[]; selfFlags?: SelfFlagId[] };
export type LiveReport = { markdown: string; findings: Finding[] | null; formatNote?: string; patterns: PatternId[]; profile: Classification["profile"]; traits: Trait[]; by: Classification["by"]; note?: string; reasons: string[] };

/* Signals, classification and picks. Used by the route, and by the client (with the fallback classifier) when no report was written. */
export async function scoreLive(raw: LiveRaw, model?: LanguageModel | null) {
  const findings = raw.findings ?? {};
  const flags = (raw.flags ?? []).filter((f) => f && f.state === "yes");
  const self = (raw.selfFlags ?? []).map((f) => SELF_TRAITS[f]).filter((t): t is Trait => !!t);
  const base = signalsFrom(findings, flags);
  const cls = await classifyProfile({ query: raw.query, findings, flags, pivots: raw.pivots }, base, self, model);
  const signals = withTraitSignals(base, self);
  const picks = pickPatterns({ signals, profile: cls.profile, traits: cls.traits }).filter((p) => p.id in PATTERNS);
  return { findings, flags, signals, cls, picks };
}

const PLATFORM = /(^|\.)(github|gitlab|linkedin|x|twitter|facebook|instagram|youtube|medium|substack|reddit|wikipedia|google|bsky|threads|mastodon|tiktok|stackoverflow|news\.ycombinator)\.[a-z.]+$/i;

/* The findings without the name only links (web and LinkedIn "maybe") and the name plus weak match web results. */
export function withoutMaybes(findings: Findings): Findings {
  const out: Findings = {};
  for (const [k, r] of Object.entries(findings) as [keyof Findings, NonNullable<Findings[keyof Findings]>][]) {
    if (!r?.facts) { out[k] = r; continue; }
    const facts = { ...r.facts };
    delete facts.maybe;
    delete facts.possibleWebResults;
    out[k] = { ...r, facts };
  }
  return out;
}

export type LiveMarkdown = Omit<LiveReport, "findings" | "formatNote">;

/* Pass one: the written report with its source links. The route sends this to the page straight away. */
export async function buildLiveMarkdown(raw: LiveRaw, write: (raw: unknown, picks: string[]) => Promise<string> = generateReportMarkdown): Promise<LiveMarkdown> {
  const { findings, flags, cls, picks } = await scoreLive(raw);
  const ids = picks.map((p) => p.id as PatternId);
  const reasons = picks.map(describePick);
  /* Name only results ("Is this you?") and maybes never reach the model, so no card can use them. */
  const forModel = withoutMaybes(findings);
  const md = await write({ query: raw.query, findings: forModel, pivots: raw.pivots, flags }, ids).catch(() => "");
  const evidence = evidenceFrom(forModel, flags);
  /* Links the scan actually found are allowed alongside the picked patterns' sources and the learn links. */
  const found = JSON.stringify({ findings: forModel, flags }).match(/https?:\/\/[^\s"\\<>]+/g) ?? [];
  const tidy = md ? cleanReportMarkdown(md, [...picksWhitelist(ids), ...found]) ?? "" : "";
  /* A breach, leak or stealer log check that found something is what lets a card talk about passwords and breaches. */
  const leaks = (["hibpTest", "leakCheck", "hudsonRock"] as const).some((k) => (findings as Record<string, { hit?: boolean } | undefined>)[k]?.hit);
  const f = findings as Record<string, { hit?: boolean; facts?: { emails?: string[]; publicEmails?: { email: string; url: string }[] } } | undefined>;
  const listed = (f.web?.facts?.publicEmails ?? []) as { email: string; url: string; own?: boolean }[];
  const siteEmail = listed.some((p) => p.own !== false && !/^https:\/\/([\w-]+\.)?github\.com\//i.test(p.url));
  /* Big platforms are named as platforms (GitHub, X), never scrubbed: only a third party's own site is. */
  const otherSites = [...new Set(listed.filter((p) => p.own === false).map((p) => { try { return new URL(p.url).hostname.replace(/^www\./, ""); } catch { return ""; } }).filter((h) => h && !PLATFORM.test(h)))];
  /* Owners of other people's repos that hold one of their commits: named in no card or paragraph. */
  const otherOwners = [...new Set(listed.filter((p) => p.own === false).map((p) => p.url.match(/^https:\/\/github\.com\/([^/]+)\/[^/]+\/commit\//)?.[1] ?? "").filter((o) => o.length >= 3))];
  const commitEmail = f.github?.hit ? f.github.facts?.emails?.[0] ?? null : null;
  const clean = tidy ? guardReport(tidy, { leaks, siteEmail, commitEmail, top: topFact(foundFacts(forModel)), otherSites, otherOwners }) : "";
  const markdown = clean ? attachSources(clean, evidence, picks.map((p) => ({ id: p.id, name: PATTERNS[p.id as PatternId].name, signals: p.reasons.signals.map((s) => s.signal) }))) : "";
  return { markdown, patterns: ids, profile: cls.profile, traits: cls.traits, by: cls.by, note: cls.note, reasons };
}

/* Pass two (format-findings.ts): turns the cards into typed findings; null keeps the plain cards. */
export const formatLive = (markdown: string, format: (markdown: string) => Promise<Formatted> = (md) => formatFindingsDetailed(md)): Promise<Formatted> =>
  markdown ? format(markdown).catch((): Formatted => ({ findings: null, why: "error" })) : Promise.resolve({ findings: null, why: "no markdown" });

export async function buildLiveReport(raw: LiveRaw, write: (raw: unknown, picks: string[]) => Promise<string> = generateReportMarkdown,
  format: (markdown: string) => Promise<Formatted> = (md) => formatFindingsDetailed(md)): Promise<LiveReport> {
  const r = await buildLiveMarkdown(raw, write);
  const pass2 = await formatLive(r.markdown, format);
  return { ...r, findings: pass2.findings, formatNote: pass2.why };
}
