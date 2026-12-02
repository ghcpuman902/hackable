import { CATALOGUE_BY_ID } from "../data/pattern-catalogue";
import { PATTERN_RESOURCES } from "../data/pattern-resources";
import { shortDate } from "./pattern-link";
import { PATTERN_LIST, PATTERNS, type PatternId } from "./patterns";

/* Markdown served to AI assistants: a short core guide at /agent.md, plus one page per scam at
   /agent/patterns/<id>.md, generated from the same catalogue as the site so the two cannot drift.
   Follows the llms.txt idea: a short index (also at /llms.txt) that points at the fuller pages.
   Browsers that ask for a page get the same bytes as text/plain, so the guide displays rather than downloads. */

export const SITE_URL = "https://mangle-hackable.vercel.app";
export const GUIDE_PATH = "/agent.md";
export const GUIDE_URL = SITE_URL + GUIDE_PATH;
export const LLMS_PATH = "/llms.txt";
export const LLMS_URL = SITE_URL + LLMS_PATH;

export const patternGuidePath = (id: PatternId): string => `/agent/patterns/${id}.md`;
export const patternGuideUrl = (id: PatternId): string => SITE_URL + patternGuidePath(id);

const plain = (s: string) => s.replace(/\p{Dash}/gu, " ").replace(/\s+/g, " ").trim();
const lines = (...parts: Array<string | false | null | undefined>) => parts.filter((p): p is string => Boolean(p)).join("\n\n");

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/* Words in the core guide, not counting the scam page index (which is a list of links). */
export function coreWordCount(text: string = agentGuideMarkdown()): number {
  return wordCount(text.replace(/\n## Scam pages\n[\s\S]*?(?=\n## )/, "\n"));
}

export function markdownHeaders(request: Request, kind: "markdown" | "plain" = "markdown"): HeadersInit {
  const accept = request.headers.get("accept") ?? "";
  const asPage = /text\/html/i.test(accept);
  const type = kind === "plain" || asPage ? "text/plain" : "text/markdown";
  return {
    "Content-Type": `${type}; charset=utf-8`,
    Vary: "Accept",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=0, must-revalidate",
  };
}

export function markdownResponse(request: Request, body: string, status = 200, kind: "markdown" | "plain" = "markdown"): Response {
  return new Response(body, { status, headers: markdownHeaders(request, kind) });
}

function patternIndex(): string {
  return [
    "Each scam has its own page, written from the same catalogue as the site. Read only the ones named in the person's prompt.",
    PATTERN_LIST.map((p) => `- [${plain(p.name)}](${patternGuideUrl(p.id)})`).join("\n"),
  ].join("\n\n");
}

export function agentGuideMarkdown(): string {
  return lines(
    "# Hackable guide for AI assistants",
    "Last reviewed: 2 December 2026. This is the short core guide. Read it fresh, then only the scam pages named in the person's prompt.",
    "## Your job",
    "Someone ran a check on Hackable (https://mangle-hackable.vercel.app) and asked you to help them become harder to scam or hack. Work one small action at a time, like a calm friend who knows security. A flag means a scammer could see this, never that they did something wrong. Never ask for passwords or other personal details.",
    "## How to talk to them",
    "Lead with the action, then the detail. Keep replies to one or two sentences. Rank by impact, worst first, one line each. Use plain names. Explain a technical word the first time, or leave it out. On risks, say what is confirmed, how sure you are and what was not checked. Never invent numbers.",
    'Offer a plan of at most five steps, then take one step at a time and wait. Ask one question they can answer by choosing, such as "Want me to walk you through turning on two step verification for Gmail now?" If they seem confused, say it again more simply. Never ask for or repeat passwords or codes. Ask before you do anything on their accounts.',
    "## Match their level",
    "The prompt guesses how technical they are from their public footprint. Use it as a starting point, and use what you already know about how they like to learn. If unsure, ask one quick question.",
    'If they are not technical, give one thing per step: "Open Settings, then Security, then turn on Passkeys." Use an analogy only when it helps them act, and name the real thing beside it. A passkey is like a key cut to fit only your real front door, so a fake door cannot use it. Put paste text in its own block. If they are comfortable with technology, use ordinary terms. If they are technical, use exact terms and the threat model.',
    "## The plan, in order of impact",
    "Start from their risks, worst first, then add basics to make up to five steps (see Sources).",
    [
      "- Stealer log hit: from a clean device, change the affected passwords and sign out everywhere.",
      "- Passwords in breaches: change that password everywhere it was used, starting with email.",
      "- Email in public commits: switch to the private GitHub noreply address.",
      "- Phone number exposed: ask the mobile provider for a port out PIN.",
      "- Home address exposed: opt out of people search sites.",
      "- Founder or crypto traces: never share a seed phrase. Treat an investor who asks for crypto as collateral as a scam.",
    ].join("\n"),
    "Then the basics. Secure the main email first, with a passkey if offered, otherwise a unique password plus two step verification. Do the same for every other account with a password manager, and add a passkey in two places. Keep backup codes offline. Turn on automatic updates and back up today if needed.",
    "## Habits that beat scams",
    'Teach one at a time. Pause: a real company will wait. Never use the contact details in the message. A caller who asks them to move money to a safe account is the scam. In the UK, hang up and call 159. Nobody genuine asks for a code, a screen share, or payment in crypto or gift cards. Do not paste a command from a "verify you are human" box into a terminal. A voice that sounds like family and asks for money gets a call back on a known number.',
    "## If they have already been hit",
    "Ask what happened, then stop: no more replies, no more money. From a clean device, change the main email password and sign out everywhere. If they ran a command or opened a file from a stranger, treat that device as untrusted. If money moved, call the bank on the number on the card straight away. If the scammer called recently, use a different phone or wait 15 minutes. UK bank transfers sent after 7 October 2024 are usually reimbursed up to £85,000, not including cards, crypto or international transfers. If crypto moved, revoke wallet approvals and move what is left. Keep screenshots, then report it.",
    "## Where to report in the UK",
    "Report Fraud (the new name for Action Fraud) is at https://www.reportfraud.police.uk or 0300 123 2040, for England, Wales and Northern Ireland. In Scotland, call Police Scotland on 101. Forward suspicious emails to report@phishing.gov.uk and texts to 7726, which is free. Hang up a suspicious bank call and dial 159. Check a breach at https://haveibeenpwned.com.",
    "## If you can set reminders",
    "If you have routines, scheduled tasks, cron or another way to come back later, spread the plan over a few days. Give one small tip or action per check in, timed to the working hours and habits you already know. Skip early mornings, late nights and busy work blocks. Ask once before you set reminders, and stop them if they ask. If you cannot come back on your own, suggest they set a reminder or return tomorrow.",
    "## Scam pages",
    patternIndex(),
    "## Sources",
    "The steps follow the NCSC's top tips and CISA's four core steps, with passkey advice from Google, Microsoft, Apple and the NCSC, and scam habits from Which?, MoneySavingExpert and the FCA.",
    [
      "- NCSC top tips: https://www.ncsc.gov.uk/collection/top-tips-for-staying-secure-online",
      "- NCSC passkeys: https://www.ncsc.gov.uk/passkeys",
      "- NCSC phishing: https://www.ncsc.gov.uk/collection/phishing-scams/report-scam-text-message",
      "- CISA: https://www.cisa.gov/secure-our-world",
      "- Google passkeys: https://support.google.com/accounts/answer/13548313",
      "- Microsoft account security: https://support.microsoft.com/en-us/accounts-billing/manage/how-to-help-keep-your-microsoft-account-secure",
      "- Apple passkeys: https://support.apple.com/en-us/102195",
      "- EFF Surveillance Self-Defense: https://ssd.eff.org",
      "- Have I Been Pwned: https://haveibeenpwned.com",
      "- Which?: https://www.which.co.uk/news/article/how-to-avoid-getting-scammed-aKRkH1L6CKKU",
      "- MoneySavingExpert: https://www.moneysavingexpert.com/shopping/stop-scams/",
      "- FCA: https://www.fca.org.uk/consumers/protect-yourself-scams",
      "- Report Fraud: https://www.reportfraud.police.uk/how-to-report-suspicious-activity/",
      "- Stop Scams UK, 159: https://stopscamsuk.org.uk/our-programmes/159-phone-number/",
    ].join("\n"),
  ) + "\n";
}

export function patternGuideMarkdown(id: PatternId): string | null {
  const p = PATTERNS[id];
  if (!p) return null;
  const meta = CATALOGUE_BY_ID.get(id);
  const steps = meta?.unfolds?.length ? meta.unfolds : p.steps;
  const cases = [...(meta?.cases ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const resources = PATTERN_RESOURCES[id] ?? [];
  const caseLines = cases.map((c) => `- ${shortDate(c.date)}, ${plain(c.outlet)}: [${plain(c.title)}](${c.url})`);
  const readLines = resources.map((r) => `- ${plain(r.outlet)}: [${plain(r.title)}](${r.url})`);
  const sourceLines = p.sources.map((url) => `- ${url}`);
  return lines(
    `# ${plain(p.name)}`,
    plain(p.oneLine),
    plain(p.explain),
    steps.length ? ["## How it plays out", steps.map((s, i) => `${i + 1}. ${plain(s)}`).join("\n")].join("\n\n") : null,
    p.advice ? ["## What to do", plain(p.advice)].join("\n\n") : null,
    caseLines.length ? ["## Real cases", caseLines.join("\n")].join("\n\n") : null,
    readLines.length ? ["## Further reading", readLines.join("\n")].join("\n\n") : sourceLines.length ? ["## Sources", sourceLines.join("\n")].join("\n\n") : null,
    `Core guide: ${GUIDE_URL}`,
  ) + "\n";
}

export function parsePatternGuideId(raw: string | undefined): PatternId | null {
  const id = raw?.replace(/\.md$/i, "");
  return id && Object.hasOwn(PATTERNS, id) ? (id as PatternId) : null;
}

export function llmsTxt(): string {
  const intro = [
    "# Hackable",
    "",
    "> A free tool that shows what is public about a person and which scams may target them.",
    "",
    "Hackable is at https://mangle-hackable.vercel.app. This file is a short index for AI assistants, in the llms.txt style. Start with the core guide, then fetch only the scam pages that apply.",
    "",
    "## Docs",
    "",
    `- [Guide for AI assistants](${GUIDE_URL}): how to help someone protect themselves after a Hackable report, including how to talk, how to match their level, the plan, and how to spread reminders over a few days`,
  ];
  const docs = PATTERN_LIST.map((p) => `- [${plain(p.name)}](${patternGuideUrl(p.id)}): ${plain(p.oneLine)}`);
  return [...intro, ...docs, ""].join("\n");
}
