import { FLAG_LABEL, type FlagId, type SelfFlagId } from "./flags";
import { GUIDE_URL, patternGuideUrl } from "./agent-guide";
import { PATTERNS, type PatternId, type Profile } from "./patterns";

export { GUIDE_PATH, GUIDE_URL, SITE_URL } from "./agent-guide";

/* The "Copy prompt" text: a short brief to paste into the person's own AI assistant. It points at the core guide
   (/agent.md) and, for each scam the report highlighted, the direct page for that scam (/agent/patterns/<id>.md).
   Those pages are generated from the catalogue, so the advice can change without touching the app. The prompt
   carries only labels the report already shows, plus one guess at how technical the person is. Never a name,
   handle, email, address, breach record or secret, and not the share link (which opens everything). */

export type PromptContext = {
  profile: Profile | null;
  flags: (FlagId | SelfFlagId)[];
  patterns: PatternId[];
  /* A GitHub profile was found for this person (a yes or no, never the handle). */
  github?: boolean;
};

/* How technical the person looks, from public traits only. A guess to start from, never a test or a score:
   - technical: a GitHub profile, their email in public code commits, or the poisoned developer tool scam (which only
     shows on developer evidence). They write or read code, so use exact terms.
   - some: a crypto worker (the profile label) or a founder (the fake investor scam only shows on a founder title or bio).
     They are at ease with technology but are not necessarily security people.
   - general: none of those, so assume no technical background and lean on everyday analogies.
   The agent is told to check this with one quick question if it seems wrong. */
export type TechLevel = "technical" | "some" | "general";
export function techLevel(ctx?: PromptContext | null): TechLevel {
  if (!ctx) return "general";
  if (ctx.github || ctx.flags.includes("public-email-in-commits") || ctx.patterns.includes("poisoned-dev-tools")) return "technical";
  if (ctx.profile === "Crypto Worker" || ctx.patterns.includes("fake-investor-crypto-collateral")) return "some";
  return "general";
}

const LEVEL_TEXT: Record<TechLevel, string> = {
  technical: "technical. My public traces suggest I work with code, so exact terms and the threat model are fine",
  some: "comfortable with technology but not a security specialist. Plain terms, with a short explanation for anything specialist",
  general: "not technical. Please use everyday words and analogies, and explain any term the first time you use it",
};

/* At most this many scams are named, most relevant first. */
export const MAX_PATTERNS = 5;

const plain = (s: string) => s.replace(/\p{Dash}/gu, " ").replace(/\s+/g, " ").trim();

export function patternLinks(ids: readonly PatternId[] = []): { id: PatternId; name: string; url: string }[] {
  const seen = new Set<PatternId>();
  const out: { id: PatternId; name: string; url: string }[] = [];
  for (const id of ids) {
    if (seen.has(id) || !PATTERNS[id]) continue;
    seen.add(id);
    out.push({ id, name: plain(PATTERNS[id].name), url: patternGuideUrl(id) });
    if (out.length === MAX_PATTERNS) break;
  }
  return out;
}

export function buildAgentPrompt(ctx?: PromptContext | null): string {
  const flags = [...new Set((ctx?.flags ?? []).map((f) => plain(FLAG_LABEL[f])))];
  const linked = patternLinks(ctx?.patterns ?? []);
  const profile = ctx?.profile ? plain(ctx.profile) : null;
  const scamLines = linked.length
    ? ["Scams it highlighted for me, most relevant first. Please read only these pages:", ...linked.map((p) => `- ${p.name}: ${p.url}`)].join("\n")
    : "";
  const known = [
    scamLines,
    flags.length > 0 && `Risks it found: ${flags.join("; ")}.`,
    profile && `My profile label: ${profile}.`,
    `How technical I seem, a guess from my public footprint: ${LEVEL_TEXT[techLevel(ctx)]}. If this looks wrong, or you already know how I like to learn, go with that and ask me one quick question to check.`,
  ].filter(Boolean);
  return [
    "You are my calm, practical security coach. I ran a check on Hackable, which shows what is public about a person, and I want your help to become harder to scam or hack.",
    `Read this short guide first and follow it: ${GUIDE_URL}`,
    ["What my report says (no passwords or personal details):", ...known].join("\n"),
    "Please work like this: give me a short plan of at most five steps with the biggest one first, then take me through it one action at a time. After each step, check in briefly and wait for me before you carry on. Ask before you touch anything on my accounts, and never ask for my passwords or codes. If you can set reminders, spread the plan over a few days as the guide says.",
  ].join("\n\n");
}
