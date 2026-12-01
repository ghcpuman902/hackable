/* Pass two of a report (see findings.ts): a small, fast model turns each card of the pass one markdown into one typed
   finding. AI SDK structured output on the Nebius provider. Any failure, timeout or answer that fails checkFindings
   returns null, and the page falls back to the plain findings. Answers are cached by markdown. */
import { generateText, NoObjectGeneratedError, Output, type LanguageModel } from "ai";
import { nebiusModel } from "./reason";
import { ACTION_MAX, checkFindings, DETAIL_MAX, factsFrom, HEADLINE_MAX, HEADLINE_WORDS, looseFindings, type Facts, type Finding } from "./findings";

/* Qwen3 30B answers in about 3 to 10 seconds here; Nemotron Lightning answers in 1 but runs long and adds facts, so it fails the checks. */
export const FORMAT_MS = 12_000;
const formatMs = () => Number(process.env.NEBIUS_FORMAT_MS) || FORMAT_MS;
const FORMAT_DEFAULT_MODEL = "Qwen/Qwen3-30B-A3B-Instruct-2507";

/* The one place that picks the pass two model. */
export function formatModel(): LanguageModel | null {
  return nebiusModel(process.env.NEBIUS_FORMAT_MODEL || FORMAT_DEFAULT_MODEL);
}

export const FORMAT_INSTRUCTIONS = `You lay out the cards of a short privacy report. You get the cards as JSON, each with its kind, its headline, its text and the sources it may cite.
For every card, in the same order, write one finding. Use only what that card says: never add a fact, a name, a number or a source.
- severity: "tip" for the TIP card and only that card; "high" for a CAUTION card (a scam that fits); "medium" for a WARNING card (a leak); "low" for a NOTE card.
- headline: a hook that names what could happen to the reader, like a magazine headline: "Take home tests that steal your logins", "Your old passwords are for sale". For the tip, the habit from that card, as a statement. Never an order to the attacker or the reader. At most ${HEADLINE_WORDS - 3} words and ${HEADLINE_MAX - 10} characters (count them), plain, no full stop. Shorter than the card's own headline. Never a label like "Breach found".
- detail: two short sentences, at most ${DETAIL_MAX} characters, written to "you". The page already shows what the scan found above it, so start from there: first what that found detail means for the reader, naming it as the card does (Hudson Rock, LeakCheck, the email address, the website), never the bare words "the site" or "the check". Then how it happens: who does what, through which channel. No advice here. A scam card says what could happen ("could", "might"), never that a scammer already did it. For the tip, one sentence naming the found detail from the other cards that it protects (the email, the site, the account, the scam) and why the habit works. Never repeat the headline, and never warn about anything the card does not show.
- action: only for the tip, the card's step as one instruction starting with a verb (Replace, Turn on, Open) with its real example, at most ${ACTION_MAX} characters, aimed at the found detail the cards name (shaped like "Give shops <name>+shop@<domain> in place of the address on <site>", filled from the cards). Keep the card's own names and numbers; add none. You may name a common free tool for that step. Every other card has no action. Never generic advice that fits anyone.
- sourceIds: ids from that card's own sources that back it, or an empty list.
Write plain British English: short everyday words, one idea per sentence, active verbs with a named actor (a scammer, a bot, you). No puffery (crucial, significant, landscape, leverage), no "not X but Y" framing, no trailing "-ing" clause, no "among them", one "may" at most. No dashes. No links.
Answer with one JSON object and nothing else: {"findings": [{"severity": "medium", "headline": "...", "detail": "...", "sourceIds": ["s1"]}, {"severity": "tip", "headline": "...", "detail": "...", "action": "...", "sourceIds": []}]}`;

export const formatPrompt = (facts: Facts) => JSON.stringify({
  cards: facts.cards.map((c, i) => ({ n: i + 1, kind: c.type, headline: c.headline, text: c.text,
    sources: c.sourceIds.map((id) => ({ id, label: facts.sources.find((s) => s.id === id)?.label ?? id })) })),
});

const CACHE_MAX = 200;
const cache = new Map<string, Finding[] | null>();
const remember = (k: string, v: Finding[] | null) => {
  cache.set(k, v);
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!);
  return v;
};

/* why: a short reason for the debug field when there are no findings. Never shown. */
export type Formatted = { findings: Finding[] | null; why?: string };

export async function formatFindings(markdown: string, model: LanguageModel | null = formatModel()): Promise<Finding[] | null> {
  return (await formatFindingsDetailed(markdown, model)).findings;
}

export async function formatFindingsDetailed(markdown: string, model: LanguageModel | null = formatModel()): Promise<Formatted> {
  const facts = factsFrom(markdown);
  if (!model) return { findings: null, why: "no model" };
  if (!facts.cards.length) return { findings: null, why: "no cards" };
  if (cache.has(markdown)) return { findings: cache.get(markdown)!, why: "cached" };
  let raw: unknown = null;
  const t0 = Date.now();
  try {
    const { output } = await generateText({
      model, instructions: FORMAT_INSTRUCTIONS, prompt: formatPrompt(facts),
      output: Output.object({ name: "Findings", schema: looseFindings }),
      temperature: 0, maxOutputTokens: 600, maxRetries: 0,
      providerOptions: { nebius: { chat_template_kwargs: { enable_thinking: false } } },
      abortSignal: AbortSignal.timeout(formatMs()),
    });
    raw = output;
  } catch (e) {
    /* A fenced or chatty answer still carries the object; anything else is a miss, which is not cached so a retry can work. */
    const why = e instanceof Error ? `${e.name}: ${e.message}`.slice(0, 200) : "error";
    if (!(NoObjectGeneratedError.isInstance(e) && e.text)) return { findings: null, why };
    try { raw = JSON.parse(e.text.match(/\{[\s\S]*\}/)?.[0] ?? "null"); } catch { return { findings: null, why }; }
  }
  const checked = checkFindings(raw, facts);
  return { findings: remember(markdown, checked.ok ? checked.findings : null), why: `${checked.ok ? "ok" : `${checked.why}: ${JSON.stringify(raw).slice(0, 600)}`} in ${Date.now() - t0}ms` };
}
