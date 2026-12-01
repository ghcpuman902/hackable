/* Code checks on pass one's markdown, before the source links go on: a card may only warn about what the scan found.
   The model reached for breach and password warnings when the results had none, and wrote advice lines between cards. */

/* leaks: a breach, leak or stealer log check found something. siteEmail: an address is listed on their own website
   (not GitHub). commitEmail: an address in their public GitHub commits or profile. */
export type GuardFacts = { leaks: boolean; siteEmail?: boolean; commitEmail?: string | null };

type Block = { text: string; card?: string; lead: boolean };

const LEAK_WORDS = /\b(breach|breaches|breached|leak|leaks|leaked|password|passwords|stealer|infected|reuse|reused)\b/i;
const LEAK_CLAIM = /\b(breach|breaches|breached|leaked|reuse|reused|old passwords?)\b/i;
const EMPTY_WARNING = /\bno (breach|breaches|leaks?|password leak|stealer logs?)\b/i;

const blocksOf = (md: string): Block[] => md.split(/\n{2,}/).map((text) => {
  const card = text.match(/^>\s?\[!(\w+)\]/)?.[1]?.toUpperCase();
  const body = text.replace(/^>\s?\[!\w+\]\s*/, "").replace(/^>\s?/gm, "").trim();
  return { text, card, lead: !card || body.startsWith("**") };
});

/* Drops, with any parts report-md split off them:
   - a WARNING about breaches, leaks, passwords or stealer logs when no such check found anything;
   - any WARNING or CAUTION claiming a breach, a leaked or reused password without one;
   - a WARNING that only says nothing was found;
   - lines between or after the cards (advice outside the TIP); footnote definitions stay. The TIP always stays. */
export function guardReport(md: string, facts: GuardFacts): string {
  /* A card and the parts report-md split off it (same type, no bold lead) are one group. */
  const groups: { card?: string; texts: string[] }[] = [];
  for (const b of blocksOf(md.trim())) {
    const last = groups.at(-1);
    if (b.card && !b.lead && last?.card === b.card) last.texts.push(b.text);
    else groups.push({ card: b.card, texts: [b.text] });
  }
  const first = groups.findIndex((g) => g.card);
  const keep = groups.filter((g, i) => {
    if (!g.card) return first < 0 || i < first || /^\[\^[^\]]+\]:/.test(g.texts[0]);
    if (g.card === "TIP") {
      /* "Swap it for a contact form" needs an address on their own site. When the address is only in their commits,
         the fitting step is GitHub's private email setting, written here from the found address. */
      if (/contact form/i.test(g.texts.join(" ")) && !facts.siteEmail && facts.commitEmail) {
        g.texts = [`> [!TIP]\n> **Keep your email out of your commits.** ${facts.commitEmail} is in your public GitHub commits, where bots and fake recruiters copy it. Turn on GitHub's "Keep my email addresses private" and commit with the noreply address it gives you.`];
      }
      return true;
    }
    const whole = g.texts.join(" ");
    if (!facts.leaks && g.card === "WARNING" && LEAK_WORDS.test(whole)) return false;
    if (!facts.leaks && LEAK_CLAIM.test(whole)) return false;
    return !(g.card === "WARNING" && EMPTY_WARNING.test(whole));
  });
  return keep.flatMap((g) => g.texts).join("\n\n") + "\n";
}
