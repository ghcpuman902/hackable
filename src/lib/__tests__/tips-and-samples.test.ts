/* Tips name what the scan found without inventing it; made-up presets never show a third-party logo. */
import { describe, expect, it } from "vitest";
import { checkFindings, factsFrom } from "../findings";
import { DEMO_FOUND, PRESET_FOUND } from "../preset-findings";
import { logoFor, SAMPLE } from "../source-logo";

const MD = `**You are The Open Book.**

> [!WARNING]
> **Spammers can write to you.** Your email kai@example.com is listed on example.com. A bot copies it into spam lists.

> [!TIP]
> **Give sites an alias.** It keeps kai@example.com off new lists. Use an alias for every new sign up.
`;
const facts = factsFrom(MD);
const answer = (action: string) => ({ findings: [
  { severity: "medium", headline: "Spam lists know your email", detail: "Your email is on your site. A bot copies it.", sourceIds: [] },
  { severity: "tip", headline: "An alias keeps spam away", detail: "It keeps kai@example.com off new lists.", action, sourceIds: [] },
] });

describe("specific tips", () => {
  it("allow the found email and a +alias of it", () => {
    expect(checkFindings(answer("Give shops kai+shop@example.com in place of kai@example.com"), facts).ok).toBe(true);
  });
  it("block an email the cards never name", () => {
    expect(checkFindings(answer("Give shops manglekuo+shop@gmail.com"), facts)).toEqual({ ok: false, why: "email 1" });
  });
});

describe("made-up presets", () => {
  it("show a neutral marker or a real labelled link, never a bare brand logo", () => {
    const all = [...Object.values(PRESET_FOUND).flat(), ...DEMO_FOUND];
    for (const f of all) expect(f.url === SAMPLE || (!!f.label && /^https:\/\/[^/]+\/.+/.test(f.url))).toBe(true);
    expect(logoFor(SAMPLE)).toEqual({ glyph: "info" });
    for (const name of ["Kai Mercer", "Ellis Grey", "Rose Hart"]) for (const f of PRESET_FOUND[name]) expect(f.url).toBe(SAMPLE);
  });
});

describe("bare urls in a card", () => {
  it("read as the site name", () => {
    const f = factsFrom("> [!TIP]\n> **Use a form.** Your email is on https://manglekuo.com/, so swap it for a form.");
    expect(f.cards[0].text).toBe("Your email is on manglekuo.com, so swap it for a form.");
  });
});

describe("the tip's step", () => {
  it("is an instruction, never a reason", () => {
    expect(checkFindings(answer("This stops bots from harvesting kai@example.com"), facts)).toEqual({ ok: false, why: "step 1" });
    expect(checkFindings(answer("Replace kai@example.com on example.com with a contact form"), facts).ok).toBe(true);
  });
});
