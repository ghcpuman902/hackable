import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildAgentPrompt, GUIDE_URL, MAX_PATTERNS, techLevel, type PromptContext } from "../agent-prompt";
import { PATTERN_LIST } from "../patterns";

const base: PromptContext = { profile: null, flags: [], patterns: [] };

describe("the copied prompt", () => {
  it("points the agent at the hosted guide by its full address", () => {
    expect(GUIDE_URL).toBe("https://mangle-hackable.vercel.app/agent.md");
    expect(buildAgentPrompt(base)).toContain(`Read this guide first and follow it: ${GUIDE_URL}`);
    expect(buildAgentPrompt()).toContain(GUIDE_URL);
  });

  it("names the scams and risks the report shows, as plain labels", () => {
    const text = buildAgentPrompt({ profile: "Crypto Worker", flags: ["passwords-in-breaches", "stealer-log-hit"], patterns: ["wallet-drainer", "sim-swap"] });
    expect(text).toContain("Wallet drainer site; SIM swap");
    expect(text).toContain("Passwords in breaches; Stealer log hit");
    expect(text).toContain("My profile label: Crypto Worker.");
  });

  it("names at most five scams, most relevant first, and no dashes outside the address", () => {
    const text = buildAgentPrompt({ profile: null, flags: [], patterns: PATTERN_LIST.map((p) => p.id) });
    const named = PATTERN_LIST.slice(0, MAX_PATTERNS).map((p) => p.name.replace(/\p{Dash}/gu, " ").replace(/\s+/g, " ").trim());
    expect(text).toContain(named.join("; "));
    expect(text).not.toContain(PATTERN_LIST[MAX_PATTERNS].name);
    expect(text.replace(GUIDE_URL, "").match(/\p{Dash}/gu)).toBeNull();
  });

  it("asks for a plan, one step at a time, check ins and approval, and never for secrets", () => {
    const text = buildAgentPrompt(base);
    expect(text).toMatch(/at most five steps/);
    expect(text).toMatch(/one action at a time/);
    expect(text).toMatch(/check in briefly and wait/);
    expect(text).toMatch(/Ask before you touch anything on my accounts/);
    expect(text).toMatch(/never ask for my passwords or codes/);
  });

  it("carries labels only: no share link, handle, email or address", () => {
    const text = buildAgentPrompt({ profile: "Crypto Worker", flags: ["public-email-in-commits"], patterns: ["wallet-drainer"], github: true });
    expect(text).not.toMatch(/\/r\/|@|https?:\/\/(?!mangle-hackable\.vercel\.app\/agent\.md)/);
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

describe("the hosted guide (public/agent.md)", () => {
  const guide = readFileSync(join(process.cwd(), "public", "agent.md"), "utf8");
  it("is markdown for an agent reader, with the sections it promises", () => {
    expect(guide.startsWith("# Hackable guide for AI assistants")).toBe(true);
    for (const h of ["## How to talk to them", "## Match their level", "## The plan, in order of impact", "## If they have already been hit", "## Sources"]) expect(guide).toContain(h);
  });
  it("links the catalogue and names only real pattern ids", () => {
    expect(guide).toContain("https://mangle-hackable.vercel.app/patterns");
    const real = new Set(PATTERN_LIST.map((p) => p.id));
    const list = guide.split("The ids are:")[1].split("\n").find((l) => l.includes("contagious-interview"))!;
    for (const id of list.split(",").map((s) => s.trim())) expect(real.has(id as never), id).toBe(true);
    for (const [, id] of guide.matchAll(/\/patterns#([a-z-]+)/g)) expect(real.has(id as never), id).toBe(true);
  });
  it("uses no long dashes and points UK readers to Report Fraud", () => {
    expect(guide).not.toMatch(/[\u2012-\u2015]/);
    expect(guide).toContain("reportfraud.police.uk");
  });
});
