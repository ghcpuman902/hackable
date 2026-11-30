/* Pass two of a report (see findings.ts): a small, fast model turns each card of the pass one markdown into one typed
   finding. AI SDK structured output on the Nebius provider. Any failure, timeout or answer that fails checkFindings
   returns null, and the page falls back to the plain findings. Answers are cached by markdown. */
import { generateText, NoObjectGeneratedError, Output, type LanguageModel } from "ai";
import { nebiusModel } from "./reason";
import { ACTION_MAX, checkFindings, DETAIL_MAX, factsFrom, HEADLINE_WORDS, looseFindings, type Facts, type Finding } from "./findings";

export const FORMAT_MS = 6000;
const FORMAT_DEFAULT_MODEL = "Qwen/Qwen3-30B-A3B-Instruct-2507";

/* The one place that picks the pass two model. */
export function formatModel(): LanguageModel | null {
  return nebiusModel(process.env.NEBIUS_FORMAT_MODEL || FORMAT_DEFAULT_MODEL);
}

export const FORMAT_INSTRUCTIONS = `You lay out the cards of a short privacy report. You get the cards as JSON, each with its kind, its headline, its text and the sources it may cite.
For every card, in the same order, write one finding. Use only what that card says: never add a fact, a name, a number or a source.
- severity: "tip" for the TIP card and only that card; "high" for a CAUTION card (a scam that fits); "medium" for a WARNING card (a leak); "low" for a NOTE card.
- headline: the point in at most ${HEADLINE_WORDS} words, plain, no full stop.
- detail: one or two short sentences, at most ${DETAIL_MAX} characters, saying what it means for the reader. Write to "you".
- action: one short step the reader can take, at most ${ACTION_MAX} characters, only if the card gives one. Otherwise leave it out.
- sourceIds: ids from that card's own sources that back it, or an empty list.
British spelling. No dashes. No links.
Answer with one JSON object and nothing else: {"findings": [{"severity": "medium", "headline": "...", "detail": "...", "action": "...", "sourceIds": ["s1"]}]}`;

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

export async function formatFindings(markdown: string, model: LanguageModel | null = formatModel()): Promise<Finding[] | null> {
  const facts = factsFrom(markdown);
  if (!model || !facts.cards.length) return null;
  if (cache.has(markdown)) return cache.get(markdown)!;
  let raw: unknown = null;
  try {
    const { output } = await generateText({
      model, instructions: FORMAT_INSTRUCTIONS, prompt: formatPrompt(facts),
      output: Output.object({ name: "Findings", schema: looseFindings }),
      temperature: 0, maxOutputTokens: 900, maxRetries: 0,
      providerOptions: { nebius: { chat_template_kwargs: { enable_thinking: false } } },
      abortSignal: AbortSignal.timeout(FORMAT_MS),
    });
    raw = output;
  } catch (e) {
    /* A fenced or chatty answer still carries the object; anything else is a miss, which is not cached so a retry can work. */
    if (!(NoObjectGeneratedError.isInstance(e) && e.text)) return null;
    try { raw = JSON.parse(e.text.match(/\{[\s\S]*\}/)?.[0] ?? "null"); } catch { return null; }
  }
  const checked = checkFindings(raw, facts);
  return remember(markdown, checked.ok ? checked.findings : null);
}
