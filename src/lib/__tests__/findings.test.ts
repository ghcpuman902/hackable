import { describe, expect, it } from "vitest";
import { MockLanguageModelV4 } from "ai/test";
import { britishise, checkFindings, factsFrom, findingsFor, findingSchema, PLAIN_HEADLINE_WORDS, plainFindings } from "../findings";
import { DEMO_FINDINGS, PRESET_FINDINGS } from "../preset-findings";
import { formatFindings } from "../format-findings";
import { DEMO_REPORT, PRESET_REPORTS } from "../preset-reports";
import { withTagLine } from "../report-tags";

const MD = DEMO_REPORT;
const facts = factsFrom(MD);
/* A good pass two answer for MD: one finding per card, the TIP last, sources only from each card. */
const good = () => ({
  findings: facts.cards.map((c) => ({
    severity: c.type === "TIP" ? "tip" : c.type === "CAUTION" ? "high" : "medium",
    headline: "Your details are easy to find",
    detail: "Anyone can join them up. That makes a believable message easier to write.",
    action: c.type === "TIP" ? "Check any request through a channel you already use" : undefined,
    sourceIds: c.sourceIds.slice(0, 1),
  })),
});

describe("facts for pass two", () => {
  it("lists every card in order with its own sources", () => {
    expect(facts.cards.length).toBeGreaterThan(0);
    expect(facts.cards.some((c) => c.type === "TIP")).toBe(true);
    for (const c of facts.cards) {
      expect(c.headline.length).toBeGreaterThan(0);
      /* The detail is what follows the bold sentence, never the bold sentence again. */
      expect(c.text.startsWith(c.headline)).toBe(false);
      for (const id of c.sourceIds) expect(facts.sources.map((s) => s.id)).toContain(id);
    }
    expect(factsFrom(MD)).toEqual(facts);
  });
  it("keeps a card that report-md split over the word cap as one card", () => {
    const split = factsFrom("> [!TIP]\n> **Use a password manager.** It makes a new password for every site.\n\n> [!TIP]\n> Then turn on two step sign in.\n\n> [!CAUTION]\n> **A new card.** With its own text.");
    expect(split.cards.map((c) => [c.type, c.headline])).toEqual([["TIP", "Use a password manager."], ["CAUTION", "A new card."]]);
    expect(split.cards[0].text).toBe("It makes a new password for every site. Then turn on two step sign in.");
  });
  it("works for every preset report", () => {
    for (const md of Object.values(PRESET_REPORTS)) expect(factsFrom(md).cards.length).toBeGreaterThan(0);
  });
});

describe("the finding schema", () => {
  it("accepts a finding inside the caps and rejects one outside", () => {
    expect(findingSchema.safeParse({ severity: "high", headline: "A short point", detail: "One sentence.", sourceIds: [] }).success).toBe(true);
    expect(findingSchema.safeParse({ severity: "urgent", headline: "A short point", detail: "One sentence.", sourceIds: [] }).success).toBe(false);
    expect(findingSchema.safeParse({ severity: "low", headline: "x".repeat(61), detail: "One sentence.", sourceIds: [] }).success).toBe(false);
    expect(findingSchema.safeParse({ severity: "low", headline: "A short point", detail: "y".repeat(221), sourceIds: [] }).success).toBe(false);
  });
});

describe("checking a pass two answer", () => {
  it("keeps a good answer", () => {
    const r = checkFindings(good(), facts);
    expect(r.ok).toBe(true);
  });
  it("tidies spelling, dashes and a trailing full stop", () => {
    const a = good();
    a.findings[0].headline = "Your favorite color is public.";
    a.findings[0].detail = "People can analyze it — then use it.";
    const r = checkFindings(a, facts);
    expect(r.ok && r.findings[0]).toMatchObject({ headline: "Your favourite colour is public", detail: "People can analyse it, then use it." });
  });
  it("keeps a step out of every card but the tip, and out of the tip's own detail", () => {
    const a = good();
    a.findings[0].action = "Sign up with an email alias";
    const tip = a.findings.findIndex((f) => f.severity === "tip");
    a.findings[tip].detail = "A stealer can only reach the machine it runs on. Use online editors like GitHub Codespaces to finish tests.";
    a.findings[tip].action = "Use GitHub Codespaces to run untrusted code";
    const r = checkFindings(a, facts);
    expect(r.ok && r.findings[0].action).toBeUndefined();
    expect(r.ok && r.findings[tip]).toMatchObject({ detail: "A stealer can only reach the machine it runs on.", action: "Use GitHub Codespaces to run untrusted code" });
  });
  it("rejects a source the card does not have", () => {
    const a = good();
    a.findings[0].sourceIds = ["s99"];
    expect(checkFindings(a, facts)).toEqual({ ok: false, why: "source 0" });
  });
  it("rejects a number the facts do not have", () => {
    const a = good();
    a.findings[0].detail = "You are in 417 breaches.";
    expect(checkFindings(a, facts)).toEqual({ ok: false, why: "number 0" });
  });
  it("rejects a link, a lost tip, a missing card and a long headline", () => {
    const link = good(); link.findings[0].detail = "See https://example.com now.";
    expect(checkFindings(link, facts).ok).toBe(false);
    const tip = good(); tip.findings.forEach((f) => (f.severity = "medium"));
    expect(checkFindings(tip, facts).ok).toBe(false);
    const short = good(); short.findings.pop();
    expect(checkFindings(short, facts)).toEqual({ ok: false, why: "count" });
    const long = good(); long.findings[0].headline = "one two three four five six seven eight nine ten eleven";
    expect(checkFindings(long, facts).ok).toBe(false);
    expect(checkFindings({ nope: true }, facts)).toEqual({ ok: false, why: "shape" });
  });
});

describe("falling back", () => {
  it("uses the plain findings when pass two is missing or wrong", () => {
    expect(findingsFor(MD).by).toBe("plain");
    expect(findingsFor(MD, { findings: [] }).by).toBe("plain");
    expect(findingsFor(MD, good()).by).toBe("model");
    /* The server sends the bare list; the tag line the page adds changes no card or source id. */
    expect(findingsFor(MD, good().findings).by).toBe("model");
    expect(findingsFor(withTagLine(MD, ["#Developer"]), good().findings).by).toBe("model");
    const plain = plainFindings(facts);
    expect(plain.length).toBe(facts.cards.length);
    expect(plain.find((f) => f.severity === "tip")).toBeTruthy();
  });
  it("makes no call without a model and returns null on a bad answer or an error", async () => {
    expect(await formatFindings(MD, null)).toBeNull();
    const bad = new MockLanguageModelV4({ doGenerate: async () => ({ content: [{ type: "text", text: '{"findings":[]}' }], finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } }, warnings: [] }) } as never);
    expect(await formatFindings(MD + "\n", bad)).toBeNull();
    const boom = new MockLanguageModelV4({ doGenerate: async () => { throw new Error("timeout"); } } as never);
    expect(await formatFindings(MD + "\n\n", boom)).toBeNull();
  });
  it("returns and caches a good answer", async () => {
    let calls = 0;
    const ok = new MockLanguageModelV4({ doGenerate: async () => { calls++; return { content: [{ type: "text", text: JSON.stringify(good()) }], finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } }, warnings: [] }; } } as never);
    const a = await formatFindings(MD, ok);
    const b = await formatFindings(MD, ok);
    expect(a?.length).toBe(facts.cards.length);
    expect(b).toEqual(a);
    expect(calls).toBe(1);
  });
});

describe("British spelling", () => {
  it("changes the common American forms and keeps capitals", () => {
    expect(britishise("Organize your favorite center")).toBe("Organise your favourite centre");
    expect(britishise("We recognized the behavior")).toBe("We recognised the behaviour");
  });
});

describe("hand written findings for presets and the demo", () => {
  it("pass the same checks as pass two, with short headlines", () => {
    for (const [md, fs] of [[DEMO_REPORT, DEMO_FINDINGS], ...Object.entries(PRESET_FINDINGS).map(([n, f]) => [PRESET_REPORTS[n], f] as const)] as const) {
      expect(checkFindings({ findings: fs }, factsFrom(md))).toMatchObject({ ok: true });
      expect(findingsFor(md, fs).by).toBe("model");
      for (const f of fs) expect(f.headline.split(/\s+/).length).toBeLessThanOrEqual(8);
    }
  });
});

const card = (type: string, body: string) => `> [!${type}]\n> ${body}`;

describe("plain findings", () => {
  it("never repeat the headline in the detail, and drop an empty detail", () => {
    for (const md of [DEMO_REPORT, ...Object.values(PRESET_REPORTS)]) {
      for (const f of plainFindings(factsFrom(md))) {
        expect(f.detail.toLowerCase().startsWith(f.headline.toLowerCase())).toBe(false);
      }
    }
    const echo = factsFrom(card("WARNING", "**Your email is public.** Your email is public. People can write to you."));
    expect(plainFindings(echo)[0]).toMatchObject({ headline: "Your email is public", detail: "People can write to you." });
    const only = factsFrom(card("NOTE", "**Your email is public.**"));
    expect(plainFindings(only)[0].detail).toBe("");
  });
  it("shorten a long bold sentence at a natural break, never at a dangling clause", () => {
    const long = factsFrom(card("WARNING", "**Your work email sits in public commits, and anyone can copy it from GitHub today.** Change it."));
    expect(plainFindings(long)[0]).toMatchObject({ headline: "Your work email sits in public commits", detail: "Anyone can copy it from GitHub today. Change it." });
    const dangling = factsFrom(card("CAUTION", "**Because everyone knows how to reach you, everyone also knows how to pretend to be you.** More."));
    expect(plainFindings(dangling)[0].headline.startsWith("Because")).toBe(true);
    expect(PLAIN_HEADLINE_WORDS).toBe(8);
  });
  it("set the tip's last sentence apart as its step", () => {
    const tip = factsFrom(card("TIP", "**Keep recruiter code off your laptop.** Its software only reaches the machine that runs it. Open it in a throwaway virtual machine."));
    expect(plainFindings(tip)[0]).toMatchObject({ detail: "Its software only reaches the machine that runs it.", action: "Open it in a throwaway virtual machine" });
    const short = factsFrom(card("TIP", "**Check the sender.** Always."));
    expect(plainFindings(short)[0].action).toBeUndefined();
  });
  it("put the tip after the risks", () => {
    const md = [card("CAUTION", "**A scam fits you.** It works like this."), card("TIP", "**Check the sender.** Always."), card("WARNING", "**Your email leaked.** In a breach.")].join("\n\n");
    expect(findingsFor(md).findings.map((f) => f.severity)).toEqual(["high", "medium", "tip"]);
  });
});
