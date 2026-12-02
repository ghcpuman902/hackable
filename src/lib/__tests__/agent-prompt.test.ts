import { describe, expect, it } from "vitest";
import {
  agentGuideMarkdown, coreWordCount, llmsTxt, parsePatternGuideId, patternGuideMarkdown,
  patternGuidePath, patternGuideUrl, wordCount,
} from "../agent-guide";
import { buildAgentPrompt, GUIDE_URL, MAX_PATTERNS, patternLinks, techLevel, type PromptContext } from "../agent-prompt";
import { PATTERN_LIST, PATTERNS } from "../patterns";

const base: PromptContext = { profile: null, flags: [], patterns: [] };
const noSiteUrls = (text: string) => text.replace(/https:\/\/mangle-hackable\.vercel\.app\/\S+/g, "URL");

describe("the copied prompt", () => {
  it("points the agent at the short hosted guide by its full address", () => {
    expect(GUIDE_URL).toBe("https://mangle-hackable.vercel.app/agent.md");
    expect(buildAgentPrompt(base)).toContain(`Read this short guide first and follow it: ${GUIDE_URL}`);
    expect(buildAgentPrompt()).toContain(GUIDE_URL);
  });

  it("lists the report's scams with a direct page for each, plus the risk and profile labels", () => {
    const text = buildAgentPrompt({ profile: "Crypto Worker", flags: ["passwords-in-breaches", "stealer-log-hit"], patterns: ["wallet-drainer", "sim-swap"] });
    expect(text).toContain(`- Wallet drainer site: ${patternGuideUrl("wallet-drainer")}`);
    expect(text).toContain(`- SIM swap: ${patternGuideUrl("sim-swap")}`);
    expect(text).toContain("Passwords in breaches; Stealer log hit");
    expect(text).toContain("My profile label: Crypto Worker.");
  });

  it("names at most five scams, most relevant first, and no dashes outside addresses", () => {
    const ids = PATTERN_LIST.map((p) => p.id);
    const text = buildAgentPrompt({ profile: null, flags: [], patterns: ids });
    const linked = patternLinks(ids);
    expect(linked).toHaveLength(MAX_PATTERNS);
    for (const p of linked) expect(text).toContain(`- ${p.name}: ${p.url}`);
    expect(text).not.toContain(PATTERNS[PATTERN_LIST[MAX_PATTERNS].id].name.replace(/\p{Dash}/gu, " "));
    expect(noSiteUrls(text)).not.toMatch(/[‒-―]/);
  });

  it("asks for a plan, one step at a time, check ins, approval, and reminders, and never for secrets", () => {
    const text = buildAgentPrompt(base);
    expect(text).toMatch(/at most five steps/);
    expect(text).toMatch(/one action at a time/);
    expect(text).toMatch(/check in briefly and wait/);
    expect(text).toMatch(/Ask before you touch anything on my accounts/);
    expect(text).toMatch(/never ask for my passwords or codes/);
    expect(text).toMatch(/If you can set reminders, spread the plan over a few days/);
  });

  it("carries labels only: no share link, handle, email or address", () => {
    const text = buildAgentPrompt({ profile: "Crypto Worker", flags: ["public-email-in-commits"], patterns: ["wallet-drainer"], github: true });
    expect(text).not.toMatch(/\/r\/|@|\?q=/);
    expect(text).not.toMatch(/https?:\/\/(?!mangle-hackable\.vercel\.app\/agent(?:\.md|\/patterns\/))/);
  });
});

describe("the technical level hint", () => {
  it("is technical for a GitHub profile or an email in public commits", () => {
    expect(techLevel({ ...base, github: true })).toBe("technical");
    expect(techLevel({ ...base, flags: ["public-email-in-commits"] })).toBe("technical");
  });
  it("is some for a crypto worker or a founder, and general otherwise", () => {
    expect(techLevel({ ...base, profile: "Crypto Worker" })).toBe("some");
    expect(techLevel({ ...base, patterns: ["fake-investor-crypto-collateral"] })).toBe("some");
    expect(techLevel(base)).toBe("general");
    expect(techLevel(null)).toBe("general");
    expect(techLevel({ ...base, profile: "High Value Individual", flags: ["in-the-news"] })).toBe("general");
  });
  it("puts the level, and a way to correct it, in the prompt", () => {
    expect(buildAgentPrompt({ ...base, github: true })).toMatch(/How technical I seem.*I work with code/);
    expect(buildAgentPrompt(base)).toMatch(/not technical.*everyday words and analogies/);
    expect(buildAgentPrompt(base)).toMatch(/ask me one quick question to check/);
  });
});

describe("the hosted guide", () => {
  const guide = agentGuideMarkdown();
  it("is a short core guide with the sections it promises", () => {
    expect(guide.startsWith("# Hackable guide for AI assistants")).toBe(true);
    for (const h of [
      "## How to talk to them", "## Match their level", "## The plan, in order of impact",
      "## Habits that beat scams", "## If they have already been hit", "## Where to report in the UK",
      "## If you can set reminders", "## Scam pages", "## Sources",
    ]) expect(guide).toContain(h);
    /* The instructional body (everything except the 26-link index and the source list) stays near the 800-word aim. */
    expect(coreWordCount(guide)).toBeLessThan(1000);
    expect(wordCount(guide)).toBeLessThan(1300);
  });
  it("links a page for every pattern, and those pages exist and stay in sync with the catalogue", () => {
    for (const p of PATTERN_LIST) {
      expect(guide).toContain(patternGuideUrl(p.id));
      const page = patternGuideMarkdown(p.id);
      expect(page, p.id).toBeTruthy();
      expect(page!).toContain(`# ${p.name.replace(/\p{Dash}/gu, " ").replace(/\s+/g, " ").trim()}`);
      expect(page!).toContain(GUIDE_URL);
      expect(parsePatternGuideId(p.id)).toBe(p.id);
      expect(parsePatternGuideId(`${p.id}.md`)).toBe(p.id);
      expect(patternGuidePath(p.id)).toBe(`/agent/patterns/${p.id}.md`);
    }
    expect(parsePatternGuideId("not-a-pattern")).toBeNull();
  });
  it("uses no long dashes and points UK readers to Report Fraud, and llms.txt points at the same pages", () => {
    expect(guide).not.toMatch(/[\u2012-\u2015]/);
    expect(guide).toContain("reportfraud.police.uk");
    const index = llmsTxt();
    expect(index.startsWith("# Hackable")).toBe(true);
    expect(index).toContain(GUIDE_URL);
    for (const p of PATTERN_LIST) expect(index).toContain(patternGuideUrl(p.id));
  });
});
