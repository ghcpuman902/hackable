/* The sheet's address, and how to read a pattern id back from a page address. Kept free of components and data so
   the provider in the layout stays small. */

import type { PatternId } from "./patterns";

export const PATTERN_STATE_KEY = "hackablePattern";

/* Every pattern id, as a record so the compiler asks for a new one here. A test pins it to fraud-patterns.json. */
export const PATTERN_IDS: Record<PatternId, true> = {
  "contagious-interview": true, "email-bomb-fake-it-support": true, "pass-the-cookie": true, "fake-boss-payment": true,
  "deepfake-crypto-giveaway": true, "state-spearphishing": true, "wallet-drainer": true, "sim-swap": true, "pig-butchering": true,
  "romance-scam": true, "task-scam": true, "fake-bank-call": true, "news-hook-phishing": true, "payroll-change": true,
  "after-move-council-letter": true, "marketplace-fake-buyer": true, "fake-booking-or-visa": true, "qr-code-phishing": true,
  "mfa-fatigue": true, "credential-stuffing": true, "voice-clone-family": true, "doxxing-swatting": true,
  "leaked-password-extortion": true, "fake-charity": true, "clickfix-fake-captcha": true, "fake-investor-crypto-collateral": true,
  "poisoned-dev-tools": true,
};

/* The shareable address of a pattern's sheet. */
export const patternHref = (id: string): string => `/patterns?pattern=${encodeURIComponent(id)}`;

/* ?pattern=<id>, or the older #<id> that /patterns has always used. Anything that is not a pattern id gives null
   (the group tabs also write a hash, such as #g-other). */
export function patternIdFromLocation(loc: { search: string; hash: string }): PatternId | null {
  const raw = new URLSearchParams(loc.search).get("pattern") ?? loc.hash.replace(/^#/, "");
  return Object.hasOwn(PATTERN_IDS, raw) ? (raw as PatternId) : null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/* 2026-09-22 as "22 Sep 2026". */
export function shortDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso;
}
