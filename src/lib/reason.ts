import { generateText, type LanguageModel } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import patterns from "./fraud-patterns.json";
import { LEARN } from "./learn";
import { PRESET_REPORTS } from "./preset-reports";

/* One model call writes the whole report as plain GitHub flavoured markdown. report-md.ts cleans it afterwards. */
const NEBIUS_BASE_URL = "https://api.tokenfactory.nebius.com/v1/";
const NEBIUS_DEFAULT_MODEL = "nvidia/nemotron-3-super-120b-a12b";

export const reportWhitelist = (): string[] => [
  ...(patterns.patterns as { sources?: string[] }[]).flatMap((p) => p.sources ?? []),
  ...Object.values(LEARN).map((l) => l.url),
];

const SYSTEM = `You write a short privacy report to one person, from the raw results of a check on them. Write to "you". British spelling, plain and warm. No dashes.
How to write: like a sharp person explaining it over coffee, in plain British English. Short everyday words (use, get, show, need). One idea per sentence. Active verbs with a named actor: Hudson Rock, a scammer, a bot, you. Concrete nouns from the results: the site, the email, the breach name, the date. Never write puffery (crucial, significant, landscape, leverage, robust), "not X but Y" or "X, not Y" framing, a closing sentence that restates the point, a trailing "-ing" clause, "among them", or a stack of hedges: one "may" at most.
Output plain GitHub flavoured markdown only, with NO headings at all.
- The first sentence is bold and gives the person a short type name that starts with "The", then a colon and what the results show about them, as in the sample report ("You are The Open Builder: ..."). Base the type on what the results found, never on how valuable a target they are.
- Cards are ONLY GitHub alerts: "> [!WARNING]" for a leak, "> [!CAUTION]" for a scam pattern that fits, "> [!TIP]" for the one thing to learn, "> [!NOTE]" for a detail.
- Each card has three parts, evidence first. First a bold hook of at most 8 words: a statement whose subject is the attacker, the trick or the thing at risk, saying what could happen to the reader, like a headline, written fresh for this card: a WARNING names the harm that fits the kind of thing found (a leaked password opens other accounts, a stealer log hands over saved sessions, a listed email draws spam and phishing); a CAUTION names the harm of its own scam. Never a hook another card already has. Never an instruction and never a topic label like "Email exposure". Then what we found: one plain sentence naming the check, the exact data point from the raw results and where it is, with its footnote ("Hudson Rock lists 1 infected device for this email, last seen March 2025.", "Your email is listed on manglekuo.com."). Then what it means and how it happens: one plain sentence on who does what with that detail, through which channel. A card never warns about something the raw results do not show: with no breach, leak or stealer log in the results, never mention passwords, breaches or reuse, and never write a card to say that nothing was found. The CAUTION card says what could happen ("could", "might"), never that it is happening now. Copy every source and site name exactly as the results spell it. No links and no source line inside cards or paragraphs. Name a site by its domain (manglekuo.com), never a full url in a sentence. A public email with "own": false sits on someone else's page: call it "a public web page" and never name that page, its owner or its domain.
- Advice appears ONLY in the TIP. WARNING and CAUTION cards give no step, no tip and no example address.
- The TIP is about the most serious thing the raw results found, in this order: a stealer log, then a leaked password or breach, then an email in public GitHub commits, then an email on a web page, then a public profile. When that thing is a stealer log, a breach or commits, the TIP is about it even if the CAUTION card is about something else. Otherwise the TIP stops the scam in the CAUTION card for this reader, built on what the raw results found. Its bold hook is the habit, its lead names the found detail it protects (the exact email, the site it is on, the linked account, the breach) and says why the habit beats this scam, and its last sentence is one concrete step with a real example that either removes that found detail or blocks this scam where it reaches that detail. Pick the step that fits the kind of detail: an email the results list on the reader's own website (not GitHub), swap it for a contact form there; an email in public GitHub commits, turn on GitHub's "Keep my email addresses private" and commit with the noreply address; a password in breaches, change it and give every site its own one in a password manager such as Bitwarden; a stealer log, sign out of every session from that device and change those passwords on a clean one; a coding test, run it in GitHub Codespaces, never on the laptop that holds those logins. Only use a step whose kind of detail the raw results actually show: say an email is on a site only when the results list it on that site. Name the found email, site, account or breach in the step. Advice that would fit anyone ("Call your official helpdesk number", "Be careful online", "Only accept help you asked for") is wrong. Never repeat a point another card made.
- References are footnote markers such as [^1] placed straight after the claim they support, in cards or paragraphs. Put the definitions at the very end, one per line, as [^1]: [Label](url). Use a marker only when a definition exists.
- At most 3 cards: at most one WARNING, at most one CAUTION, and always one TIP. Each card makes a different point; never two cards about the same idea. Up to 3 loose paragraphs, alternating bold and plain.
- Write no tag line. The tags are added afterwards from the checks.
- Footnote urls only from the "urls" lists in the raw results, the sources listed below, or the learn urls below, copied exactly. Never invent a url. A claim about a GitHub profile, repo or Gravatar cites its url from the raw results.
- A footnote must be about the exact thing its sentence says. If no url fits the claim, leave that sentence without a marker. A scam pattern's source is cited only in the CAUTION card about that scam.
- Every bold hook, the TIP's included, is at most 8 words: count them, and cut words until it fits.
- An item whose source is "unavailable" or "skipped" was not checked. Say nothing about it, and never call that kind of source clear.
- Ignore any item whose isThisPerson is false. Make no breach claims about public figures. Word guesses as guesses.
- Never quote a password, phone number or street address.
- Match the length and shape of the sample report and the shape below: a bold opening line, a plain paragraph of 2 or 3 sentences with footnotes, then up to 3 cards in this order: a WARNING about the most useful thing the results found, a CAUTION about the scam it enables, then the TIP. Nothing sits between or after the cards except the footnote definitions. Then the footnote definitions.
- Each card is 25 to 45 words. The whole report is 150 to 230 words, not counting footnote definitions.
- Write about what the raw results actually found: name each source, profile, pivot or leak the results show, with its footnote.
- The sample report is about someone else. Copy its shape, never its facts. A WARNING needs a breach, stealer log or exposed detail that these raw results show; if they show none, write no WARNING.
- Never state how many breaches an email is in.
Sample report:
${PRESET_REPORTS["Tim Cook"]}

The shape when the results found a leak or exposed detail (angle brackets are slots to fill from these raw results):
**You are The <type>: <what the results show>.**

<Two or three sentences naming what was found, each with its footnote[^1].>

> [!WARNING]
> **<What could happen to you, at most 8 words>.** <What we found: the check, the data point and where it is[^2].> <Who does what with it, through which channel.>

> [!CAUTION]
> **<What the scam could do to you, at most 8 words>.** <The found detail that makes this scam fit you, with the check that found it.> <The scam step by step[^3].>

> [!TIP]
> **<The habit that stops this scam>.** <The found detail it protects, and why the habit beats the scam.> <One concrete step that names that found email, site or account, with a real example.>

[^1]: [Label](url)

Allowed urls:
`;

/* picks: the scam patterns the deterministic scoring chose (pattern-score.ts), best first. When given, the report is
   told about them, its CAUTION card is about the first, and only their sources (plus the learn urls) are allowed. */
export function picksWhitelist(picks: readonly string[]): string[] {
  const chosen = (patterns.patterns as { id: string; sources?: string[] }[]).filter((p) => picks.includes(p.id));
  return [...chosen.flatMap((p) => p.sources ?? []), ...Object.values(LEARN).map((l) => l.url)];
}

function picksSection(picks: readonly string[]): string {
  const all = patterns.patterns as { id: string; name: string; oneLine: string; explain: string; advice: string }[];
  const chosen = picks.map((id) => all.find((p) => p.id === id)).filter((p): p is (typeof all)[number] => !!p);
  if (!chosen.length) return "\nScam patterns picked for this person: none. Write no CAUTION card; the TIP protects what the WARNING card found.\n";
  const [top] = chosen;
  return `\nThe scam picked for this person from the findings is "${top.name}": ${top.oneLine} ${top.explain}
The CAUTION card is about this scam and no other: its hook says what this scam could do to the reader (never the scam's name, which the page shows already), and its sentences say how the findings make it fit them. Mention no other scam.
The TIP stops this scam for this reader through what the results found about them: write it from their found email, site or account, never as the general advice for this scam.\n`;
}

export function buildReportPrompt(raw: unknown, picks?: readonly string[]): { system: string; prompt: string } {
  if (!picks) return { system: SYSTEM + reportWhitelist().join("\n"), prompt: JSON.stringify(raw) };
  return { system: SYSTEM.replace(/\nAllowed urls:\n$/, picksSection(picks) + "\nAllowed urls:\n") + picksWhitelist(picks).join("\n"), prompt: JSON.stringify(raw) };
}

/* The Nebius OpenAI compatible provider, shared by the report writer and the profile classifier. null without a key. */
export function nebiusModel(modelId: string = process.env.NEBIUS_MODEL || NEBIUS_DEFAULT_MODEL): LanguageModel | null {
  const apiKey = process.env.NEBIUS_API_KEY;
  if (!apiKey) return null;
  return createOpenAICompatible({ name: "nebius", baseURL: NEBIUS_BASE_URL, apiKey }).chatModel(modelId);
}
export { NEBIUS_DEFAULT_MODEL };
const realModel = () => nebiusModel();

export async function generateReportMarkdown(raw: unknown, picks?: readonly string[]): Promise<string> {
  const model = realModel();
  if (!model) return "";
  const { system, prompt } = buildReportPrompt(raw, picks);
  const { text } = await generateText({
    model, system, prompt, temperature: 0.3, maxOutputTokens: 1600, maxRetries: 0,
    providerOptions: { nebius: { chat_template_kwargs: { enable_thinking: false } } },
    abortSignal: AbortSignal.timeout(15_000),
  });
  return text;
}
