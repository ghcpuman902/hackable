/* Pass two of a report (see findings.ts): a small, fast model turns each card of the pass one markdown into one typed
   finding. AI SDK structured output on the Nebius provider. Any failure, timeout or answer that fails checkFindings
   returns null, and the page falls back to the plain findings. Answers are cached by markdown. */
import { generateText, NoObjectGeneratedError, Output, type LanguageModel } from "ai";
import { nebiusModel } from "./reason";
import { checkFindings, DETAIL_MAX, factsFrom, HEADLINE_MAX, HEADLINE_WORDS, looseFindings, type Facts, type Finding } from "./findings";

/* Qwen3 30B answers in about 3 to 10 seconds here; Nemotron Lightning answers in 1 but runs long and adds facts, so it fails the checks.
   FORMAT_MS is the budget for both tries together: an answer that fails a check is asked for once more, with the check
   it failed, when at least RETRY_MIN_MS is left. The page shows the plain cards meanwhile, so the wait is never blank. */
export const FORMAT_MS = 16_000;
export const RETRY_MIN_MS = 5_000;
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
- action: leave it out on every card. The page ends the report with one step of its own.
- sourceIds: ids from that card's own sources that back it, or an empty list.
Write plain British English: short everyday words, one idea per sentence, active verbs with a named actor (a scammer, a bot, you). No puffery (crucial, significant, landscape, leverage), no "not X but Y" framing, no trailing "-ing" clause, no "among them", one "may" at most. No dashes. No links.
Answer with one JSON object and nothing else: {"findings": [{"severity": "medium", "headline": "...", "detail": "...", "sourceIds": ["s1"]}, {"severity": "tip", "headline": "...", "detail": "...", "sourceIds": []}]}`;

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

/* Why a try gave no findings: it ran out of time, its answer failed a check (which one), or the call failed. */
export type FormatOutcome = "ok" | "timeout" | "check" | "error";
type Try = { raw: unknown; outcome: "answer" } | { outcome: "timeout" | "error"; why: string };

/* A failed check named back to the model, so the second try fixes that card. */
export function retryNote(why: string): string {
  const n = Number(why.match(/\d+/)?.[0] ?? -1) + 1;
  const card = n > 0 ? `card ${n}` : "your answer";
  const fix: Record<string, string> = {
    length: `keep its headline within ${HEADLINE_WORDS - 3} words and its detail to two sentences`,
    caps: `keep its headline within ${HEADLINE_MAX - 10} characters and its detail within ${DETAIL_MAX} characters`,
    number: "use only the numbers that card has", email: "use only the email addresses the cards name", link: "write no link or web address",
    source: "cite only that card's own source ids", spelling: "use British spelling", tip: "mark only the TIP card as the tip",
    severity: "use one of high, medium, low or tip", count: "write exactly one finding per card, in order", shape: "answer with the JSON object only",
  };
  const kind = why.split(" ")[0];
  return `Your last answer failed a check on ${card}: ${fix[kind] ?? "follow every rule"}. Write all the findings again.`;
}

async function askOnce(model: LanguageModel, facts: Facts, ms: number, note?: string): Promise<Try> {
  try {
    const { output } = await generateText({
      model, instructions: FORMAT_INSTRUCTIONS, prompt: note ? `${formatPrompt(facts)}\n${note}` : formatPrompt(facts),
      output: Output.object({ name: "Findings", schema: looseFindings }),
      temperature: note ? 0.2 : 0, maxOutputTokens: 600, maxRetries: 0,
      providerOptions: { nebius: { chat_template_kwargs: { enable_thinking: false } } },
      abortSignal: AbortSignal.timeout(ms),
    });
    return { raw: output, outcome: "answer" };
  } catch (e) {
    /* A fenced or chatty answer still carries the object. */
    if (NoObjectGeneratedError.isInstance(e) && e.text) {
      try { return { raw: JSON.parse(e.text.match(/\{[\s\S]*\}/)?.[0] ?? "null"), outcome: "answer" }; } catch { /* below */ }
    }
    const why = e instanceof Error ? `${e.name}: ${e.message}`.slice(0, 200) : "error";
    return { outcome: /timeout|abort/i.test(why) ? "timeout" : "error", why };
  }
}

/* One line per report in the server log, so the fallback rate and its causes can be counted. */
const logFormat = (o: { outcome: FormatOutcome; tries: string[]; ms: number }) => { console.info(`[format] ${JSON.stringify(o)}`); };

export async function formatFindingsDetailed(markdown: string, model: LanguageModel | null = formatModel(), budgetMs = formatMs()): Promise<Formatted> {
  const facts = factsFrom(markdown);
  if (!model) return { findings: null, why: "no model" };
  if (!facts.cards.length) return { findings: null, why: "no cards" };
  if (cache.has(markdown)) return { findings: cache.get(markdown)!, why: "cached" };
  const t0 = Date.now();
  const tries: string[] = [];
  let note: string | undefined;
  let outcome: FormatOutcome = "error";
  let last = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    const left = budgetMs - (Date.now() - t0);
    if (attempt === 2 && left < RETRY_MIN_MS) break;
    const r = await askOnce(model, facts, left, note);
    if (r.outcome !== "answer") {
      outcome = r.outcome; last = r.why; tries.push(`${r.outcome} ${r.why.slice(0, 60)}`);
      if (r.outcome === "timeout") break;
      continue;
    }
    const checked = checkFindings(r.raw, facts);
    if (checked.ok) {
      tries.push("ok");
      logFormat({ outcome: "ok", tries, ms: Date.now() - t0 });
      return { findings: remember(markdown, checked.findings), why: `ok in ${Date.now() - t0}ms${attempt > 1 ? ` after ${tries[0]}` : ""}` };
    }
    outcome = "check"; last = `${checked.why}: ${JSON.stringify(r.raw).slice(0, 400)}`; tries.push(`check ${checked.why}`);
    note = retryNote(checked.why);
  }
  logFormat({ outcome, tries, ms: Date.now() - t0 });
  /* A check failure is cached (the same markdown fails the same way); a timeout or error is not, so a later run can work. */
  const findings = outcome === "check" ? remember(markdown, null) : null;
  return { findings, why: `fallback ${outcome} (${tries.join(", ")}) in ${Date.now() - t0}ms: ${last}` };
}
