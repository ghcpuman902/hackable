/* The second pass of a report. Pass one (reason.ts) writes markdown from the raw results: the facts, with their sources
   as footnotes. Pass two (format-findings.ts) has a small model rewrite each card of that markdown into one typed
   finding, which the page lays out as a designed card. This file is the pure half: the facts handed to pass two, the
   schema, the checks every answer must pass, and the deterministic findings used whenever pass two is missing or fails. */
import { z } from "zod";
import { parseReport, type ReportBlock } from "./report-md";
import { sameUrl } from "./report-refs";

export const SEVERITIES = ["high", "medium", "low", "tip"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const HEADLINE_MAX = 60;
export const HEADLINE_WORDS = 10;
export const DETAIL_MAX = 220;
export const ACTION_MAX = 110;

export const findingSchema = z.object({
  severity: z.enum(SEVERITIES),
  headline: z.string().min(3).max(HEADLINE_MAX),
  detail: z.string().min(3).max(DETAIL_MAX),
  action: z.string().min(3).max(ACTION_MAX).optional(),
  sourceIds: z.array(z.string()).max(4),
});
export type Finding = z.infer<typeof findingSchema>;

/* What the model may send back: loose, so a stray null or a missing list is tidied before the strict checks decide. */
export const looseFindings = z.object({
  findings: z.array(z.object({
    severity: z.string(), headline: z.string(), detail: z.string(),
    action: z.string().nullish(), sourceIds: z.array(z.union([z.string(), z.number()])).nullish(),
  })),
});

export type FactSource = { id: string; label: string; url: string };
export type FactCard = { type: string; headline: string; text: string; sourceIds: string[] };
export type Facts = { cards: FactCard[]; sources: FactSource[] };

/* Markdown to plain words: chips and links keep their label, bold marks go. */
/* A bare url in a sentence reads as its site name (https://manglekuo.com/ becomes manglekuo.com). */
const plain = (s: string) => s.replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/https?:\/\/(?:www\.)?([\w.-]+\.[a-z]{2,})\/?(?=[\s,.;:)]|$)/gi, "$1").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();

/* The facts pass two may use: every card of the pass one markdown, in order, with its own sources. Sources are
   numbered s1, s2… in the order they first appear anywhere in the report, so the same markdown always gives the same ids. */
const cardBody = (b: ReportBlock) => b.markdown.replace(/^>[ \t]?\[!\w+\][ \t]*/, "").replace(/^>[ \t]?/gm, "").trim();

/* report-md splits a card over the word cap at a sentence boundary; the parts after the first carry no bold lead and
   belong to the card before them, so they are one card, never a second card with the same advice. */
export const isFollowOn = (blocks: readonly ReportBlock[], i: number): boolean =>
  i > 0 && blocks[i].kind === "card" && blocks[i - 1].kind === "card" && blocks[i].type === blocks[i - 1].type && !cardBody(blocks[i]).startsWith("**");

export function factsFrom(markdown: string): Facts {
  const { blocks } = parseReport(markdown);
  const sources: FactSource[] = [];
  const idOf = (url: string, label: string) => {
    let s = sources.find((x) => sameUrl(x.url, url));
    if (!s) sources.push((s = { id: `s${sources.length + 1}`, label, url }));
    return s.id;
  };
  const cards: FactCard[] = [];
  for (const [i, b] of blocks.entries()) {
    const ids = b.refs.map((r) => idOf(r.url, r.label));
    if (b.kind !== "card") continue;
    const body = cardBody(b);
    const prev = cards[cards.length - 1];
    if (prev && isFollowOn(blocks, i)) {
      prev.text = plain(`${prev.text} ${body}`);
      prev.sourceIds = [...new Set([...prev.sourceIds, ...ids])];
      continue;
    }
    const lead = body.match(/^\*\*([^*]+)\*\*/);
    cards.push({ type: b.type ?? "NOTE", headline: plain(lead ? lead[1] : ""), text: plain(lead ? body.slice(lead[0].length) : body), sourceIds: [...new Set(ids)] });
  }
  return { cards, sources };
}

/* ---- Wording rules every finding keeps ---- */

/* American spellings the reports tend to slip into, made British. Case is kept for the first letter. */
const SPELL: [RegExp, string][] = [
  [/\b(organi|reali|recogni|authori|priori|minimi|maximi|summari|categori|apologi|criti|personali|monetis?i|customi)z(e|es|ed|ing|ation|ations)\b/gi, "$1s$2"],
  [/\banalyz(e|es|ed|ing)\b/gi, "analys$1"],
  [/\b(colo|behavio|favo|neighbo|hono|labo|rumo)r(s|ed|ing|ite|ites|hood|able)?\b/gi, "$1ur$2"],
  [/\bcenter(s|ed)?\b/gi, "centre$1"],
  [/\bcatalog(s)?\b/gi, "catalogue$1"],
  [/\bdefense\b/gi, "defence"],
  [/\benroll(ment|s)?\b/gi, "enrol$1"],
];
export function britishise(s: string): string {
  return SPELL.reduce((t, [re, to]) => t.replace(re, (m, ...g) => {
    const out = to.replace(/\$(\d)/g, (_, n) => g[+n - 1] ?? "");
    return m[0] === m[0].toUpperCase() ? out[0].toUpperCase() + out.slice(1) : out;
  }), s);
}
const AMERICAN = /\b(organiz|realiz|recogniz|authoriz|prioritiz|analyz|color|behavior|favorite|neighbor|center|catalog\b|defense)/i;

/* Dashes become commas, as in report-md; hyphens inside words stay. */
const noDashes = (t: string) => t.replace(/[ \t]*[—–][ \t]*/g, ", ").replace(/[ \t]+-[ \t]+/g, ", ");
const tidy = (s: string) => noDashes(britishise(s.replace(/\s+/g, " ").trim()));
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const sentences = (s: string) => s.split(/(?<=[.!?])\s+(?=\S)/).filter(Boolean).length;
const firstSentences = (s: string, n: number) => s.split(/(?<=[.!?])\s+(?=\S)/).filter(Boolean).slice(0, n).join(" ");
const numbers = (s: string) => s.match(/\d+(?:[.,]\d+)*/g) ?? [];

export type Check = { ok: true; findings: Finding[] } | { ok: false; why: string };

/* The tip's detail says why and its action says what to do, so a detail sentence that restates the action (half or
   more of the action's content words) is dropped. The detail is kept whole if nothing would be left. */
const STOP = new Set(["your", "with", "that", "this", "from", "they", "them", "their", "have", "into", "when", "what", "like", "only", "every", "about"]);
const contentWords = (s: string) => new Set(s.toLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, " ").split(/\s+/).filter((w) => w.length > 3 && !STOP.has(w)));
export function withoutStep(detail: string, action?: string): string {
  const step = action ? contentWords(action) : new Set<string>();
  if (!step.size) return detail;
  const parts = detail.split(/(?<=[.!?])\s+(?=\S)/);
  const kept = parts.filter((p) => [...contentWords(p)].filter((w) => step.has(w)).length * 2 < step.size);
  return kept.length ? kept.join(" ") : detail;
}

const emails = (t: string) => t.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? [];
/* An email the cards name, or a +alias of one (the tip may suggest you+shop@ for an exposed you@). */
const knownEmail = (e: string, factText: string): boolean => {
  const lower = factText.toLowerCase();
  const [local, domain] = e.toLowerCase().split("@");
  return lower.includes(`${local}@${domain}`) || lower.includes(`${local.split("+")[0]}@${domain}`);
};

/* The checks every pass two answer must pass, or the page uses the deterministic findings instead:
   one finding per card, in order; the TIP card stays the tip and alone carries a step; sources only from that card;
   no number, email, url or American spelling that the facts do not have (a +alias of a found email is fine); and the length caps. */
export function checkFindings(raw: unknown, facts: Facts): Check {
  const loose = looseFindings.safeParse(raw);
  if (!loose.success) return { ok: false, why: "shape" };
  const list = loose.data.findings;
  if (list.length !== facts.cards.length) return { ok: false, why: "count" };
  const factText = facts.cards.map((c) => `${c.headline} ${c.text}`).join(" ");
  const known = new Set(numbers(factText));
  const out: Finding[] = [];
  for (const [i, f] of list.entries()) {
    const card = facts.cards[i];
    const severity = f.severity.trim().toLowerCase();
    if (!(SEVERITIES as readonly string[]).includes(severity)) return { ok: false, why: `severity ${i}` };
    if ((severity === "tip") !== (card.type === "TIP")) return { ok: false, why: `tip ${i}` };
    const headline = tidy(f.headline).replace(/[.!]+$/, "");
    /* Advice lives in the tip alone, so a step on any other card is dropped rather than shown twice. */
    const action = severity === "tip" && f.action && f.action.trim() ? tidy(f.action).replace(/[.!]+$/, "") : undefined;
    /* A third sentence is cut rather than failing the whole answer: cutting adds nothing the cards did not say. */
    const detail = firstSentences(withoutStep(tidy(f.detail), action), 2);
    const sourceIds = [...new Set((f.sourceIds ?? []).map(String))];
    if (sourceIds.some((id) => !card.sourceIds.includes(id))) return { ok: false, why: `source ${i}` };
    const all = [headline, detail, action ?? ""].join(" ");
    if (/https?:|www\.|\]\(/i.test(all)) return { ok: false, why: `link ${i}` };
    if (numbers(all).some((n) => !known.has(n))) return { ok: false, why: `number ${i}` };
    if (emails(all).some((e) => !knownEmail(e, factText))) return { ok: false, why: `email ${i}` };
    /* The step is an instruction ("Replace…", "Turn on…"), never a reason ("This stops bots…"). */
    if (action && /^(this|that|it|these|those|which|so|because)\b/i.test(action)) return { ok: false, why: `step ${i}` };
    if (AMERICAN.test(all)) return { ok: false, why: `spelling ${i}` };
    if (words(headline) > HEADLINE_WORDS || sentences(detail) > 2) return { ok: false, why: `length ${i}` };
    const strict = findingSchema.safeParse({ severity, headline, detail, action, sourceIds });
    if (!strict.success) return { ok: false, why: `caps ${i}` };
    out.push(strict.data);
  }
  return { ok: true, findings: out };
}

const SEVERITY_OF: Record<string, Severity> = { CAUTION: "high", WARNING: "medium", NOTE: "low", TIP: "tip" };

export const PLAIN_HEADLINE_WORDS = 8;
const strip = (s: string) => s.replace(/[.!?]+$/, "").trim();
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const norm = (s: string) => strip(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/* A long bold sentence is split at its first comma, colon or semicolon when the part before it is a short headline on its
   own (not a dangling "Because…" or "If…" clause); the rest opens the detail. Otherwise the sentence stays whole. */
function shortHeadline(sentence: string): { headline: string; rest: string } {
  const h = strip(sentence);
  if (words(h) <= PLAIN_HEADLINE_WORDS) return { headline: h, rest: "" };
  const m = h.match(/^(.+?)[,:;]\s+(.+)$/);
  if (m && words(m[1]) >= 3 && words(m[1]) <= PLAIN_HEADLINE_WORDS && !/^(because|if|when|as|since|although|while|so)\b/i.test(m[1]))
    return { headline: m[1], rest: cap(m[2].replace(/^(and|but|so)\s+/i, "")) + "." };
  return { headline: h, rest: "" };
}

/* The detail never repeats the headline: a first sentence that is the headline again is dropped. */
function withoutHeadline(text: string, headline: string): string {
  const first = text.match(/^(.+?[.!?])(\s+|$)/);
  if (first && norm(first[1]) === norm(headline)) return text.slice(first[0].length).trim();
  if (norm(text) === norm(headline)) return "";
  return text;
}

/* Pass two missing, slow or rejected: the same cards straight from the markdown, the bold sentence (shortened where it
   has a natural break) as the headline, and the plain sentences as the detail, never repeating the headline. */
export function plainFindings(facts: Facts): Finding[] {
  return facts.cards.map((c) => {
    const lead = c.headline || (c.text.match(/^(.+?[.!?])(\s|$)/)?.[1] ?? c.text);
    const { headline, rest } = shortHeadline(lead);
    const detail = withoutHeadline([rest, withoutHeadline(c.text, lead)].filter(Boolean).join(" "), headline);
    const severity = SEVERITY_OF[c.type] ?? "low";
    return severity === "tip" ? { ...tipStep(detail), severity, headline, sourceIds: c.sourceIds } : { severity, headline, detail, sourceIds: c.sourceIds };
  });
}

/* The tip's last sentence is its concrete step (reason.ts asks for it there), so the plain card sets it apart as the
   action, as pass two does. Only when a sentence of why is left above it and the step fits the action cap. */
function tipStep(detail: string): { detail: string; action?: string } {
  const parts = detail.split(/(?<=[.!?])\s+(?=\S)/);
  const step = parts.at(-1)?.replace(/[.!]+$/, "") ?? "";
  if (parts.length < 2 || step.length < 3 || step.length > ACTION_MAX) return { detail };
  return { detail: parts.slice(0, -1).join(" "), action: step };
}

/* Risks first, then the tip, whatever order the cards came in. Stable within each group. */
export const tipLast = (fs: Finding[]) => [...fs.filter((f) => f.severity !== "tip"), ...fs.filter((f) => f.severity === "tip")];

/* What the page shows: pass two's (or hand written) findings when they still check out against this markdown, else the plain ones.
   fromModel is the list the server sends (or the model's whole { findings } object). */
export function findingsFor(markdown: string, fromModel?: unknown): { findings: Finding[]; sources: FactSource[]; by: "model" | "plain" } {
  const facts = factsFrom(markdown);
  const answer = Array.isArray(fromModel) ? { findings: fromModel } : fromModel;
  const checked = answer ? checkFindings(answer, facts) : null;
  /* The checks compare card by card in the markdown's order; only the layout then moves the tip after the risks. */
  return checked?.ok ? { findings: tipLast(checked.findings), sources: facts.sources, by: "model" } : { findings: tipLast(plainFindings(facts)), sources: facts.sources, by: "plain" };
}
