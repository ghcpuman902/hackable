/* For the dev page /dev/profiles: every classifier profile with the catalogue patterns the real scoring can show
   under it. Pure, built on pattern-score.ts and the catalogue, so it never drifts from what reports pick. */
import { PATTERN_CATALOGUE, type PatternMeta, type Signal } from "../data/pattern-catalogue";
import { CLASS_PROFILES, MAX_PICKS, MIN_SIGNAL, SELF_TRAITS, THRESHOLD, pickPatterns, scorePatterns } from "./pattern-score";
import { PATTERNS, type PatternId } from "./patterns";

export type MatrixProfile = (typeof CLASS_PROFILES)[number] | "none";
export type MatrixEntry = {
  id: string; name: string; oneLine: string; inReports: boolean; targeted: boolean;
  /* Fewest signals, strongest first, that put the pattern at or over the threshold for this profile; null if none do. */
  minSignals: Signal[] | null; minScore: number; maxScore: number;
  /* The same, using only signals a live scan can produce. */
  liveSignals: Signal[] | null;
  /* Picked in the top three when only minSignals were found. */
  topThree: boolean; weights: { signal: Signal; weight: number }[]; prevalence: string;
};

/* public-role and large-following only come from self reported executive or public figure traits, and no self flag
   gives those today, so a live scan can never produce them. */
const selfTraits = new Set(Object.values(SELF_TRAITS));
export const NOT_LIVE: ReadonlySet<Signal> = new Set<Signal>([
  ...(selfTraits.has("executive") || selfTraits.has("public-figure") ? [] : ["public-role" as const]),
  ...(selfTraits.has("public-figure") ? [] : ["large-following" as const]),
]);

const nameOf = (p: PatternMeta) => PATTERNS[p.id as PatternId]?.name ?? p.name ?? p.id;
const lineOf = (p: PatternMeta) => PATTERNS[p.id as PatternId]?.oneLine ?? p.oneLine ?? "";
const scoreOf = (p: PatternMeta, signals: Signal[], profile: MatrixProfile, traits = p.targets.traits) =>
  scorePatterns({ signals, profile, traits }).find((s) => s.id === p.id)!.score;

function fewest(p: PatternMeta, profile: MatrixProfile, allowed: (s: Signal) => boolean): Signal[] | null {
  const sorted = [...p.signals].filter((s) => allowed(s.signal)).sort((a, b) => b.weight - a.weight);
  for (let n = 1; n <= sorted.length; n++) {
    const set = sorted.slice(0, n).map((s) => s.signal);
    if (scoreOf(p, set, profile, []) >= THRESHOLD) return set;
  }
  return null;
}

export function entryFor(p: PatternMeta, profile: MatrixProfile): MatrixEntry {
  const sorted = [...p.signals].sort((a, b) => b.weight - a.weight);
  const minSignals = fewest(p, profile, () => true);
  const liveSignals = fewest(p, profile, (s) => !NOT_LIVE.has(s));
  const all = sorted.map((s) => s.signal);
  return {
    id: p.id, name: nameOf(p), oneLine: lineOf(p), inReports: p.id in PATTERNS,
    targeted: profile !== "none" && p.targets.profiles.includes(profile),
    minSignals, liveSignals, minScore: minSignals ? scoreOf(p, minSignals, profile, []) : 0, maxScore: scoreOf(p, all, profile),
    topThree: !!minSignals && pickPatterns({ signals: minSignals, profile }).some((s) => s.id === p.id),
    weights: sorted.map((s) => ({ signal: s.signal, weight: s.weight })),
    prevalence: `${p.prevalence.level}, ${p.prevalence.trend}`,
  };
}

/* Under each profile: the patterns aimed at it first (they get the profile bonus), best first. */
export function profileMatrix(catalogue: readonly PatternMeta[] = PATTERN_CATALOGUE) {
  const profiles: MatrixProfile[] = [...CLASS_PROFILES, "none"];
  const rows = profiles.map((profile) => ({
    profile,
    targeted: catalogue.filter((p) => profile !== "none" && p.targets.profiles.includes(profile)).map((p) => entryFor(p, profile))
      .sort((a, b) => b.maxScore - a.maxScore || a.name.localeCompare(b.name)),
  }));
  const aimed = new Set(rows.flatMap((r) => r.targeted.map((e) => e.id)));
  return {
    profiles: rows,
    /* Aimed at no classifier profile: these only show from findings, with no profile bonus. */
    noProfile: catalogue.filter((p) => !aimed.has(p.id)).map((p) => entryFor(p, "none")),
    /* Can never reach the threshold, whatever is found and whichever profile. */
    unreachable: catalogue.filter((p) => profiles.every((pr) => !entryFor(p, pr).minSignals)).map((p) => p.id),
    /* Reachable in principle, but not from what a live scan can find today. */
    notLive: catalogue.filter((p) => profiles.every((pr) => !entryFor(p, pr).liveSignals)).map((p) => p.id),
    notLiveSignals: [...NOT_LIVE],
    /* In the catalogue but missing from fraud-patterns.json, so live reports filter them out. */
    notInReports: catalogue.filter((p) => !(p.id in PATTERNS)).map((p) => p.id),
    rules: { threshold: THRESHOLD, minSignal: MIN_SIGNAL, maxPicks: MAX_PICKS },
    total: catalogue.length,
  };
}
