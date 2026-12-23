import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CATALOGUE_BY_ID, CATALOGUE_SOURCES, PATTERN_CATALOGUE, type Signal, type Trait } from "../../data/pattern-catalogue";
import { PATTERN_RESOURCES } from "../../data/pattern-resources";
import { SCENE_IDS } from "../../components/pattern-scenes";
import fraud from "../fraud-patterns.json";
import { llmsTxt, patternGuideMarkdown, patternGuideUrl } from "../agent-guide";
import { techLevel } from "../agent-prompt";
import { outputFlags } from "../flags";
import { LEARN, LEARN_KEYS } from "../learn";
import { PATTERN_IDS } from "../pattern-link";
import { CLASS_PROFILES, fromSignals, MIN_SIGNAL, pickPatterns, scorePatterns, signalsFrom, THRESHOLD, withTraitSignals, type Findings } from "../pattern-score";
import { PATTERNS, patternsFor } from "../patterns";
import { PRESETS } from "../presets";

const ID = "poisoned-dev-tools";
const CI = "contagious-interview";
const MCP = "https://thehackernews.com/2026/12/fake-mcp-servers-on-github-target.html";
const PYPI = "https://thehackernews.com/2026/12/8-malicious-pypi-packages-use-python.html";
const ZOTERO = "https://thehackernews.com/2026/12/official-zotero-mcp-server-release.html";
const PYMILVUS = "https://thehackernews.com/2026/12/hackers-abuse-pymilvus-release-pipeline.html";
const WITHOUT = PATTERN_CATALOGUE.filter((p) => p.id !== ID);

/* What the live report does: signals from the findings, the classifier's fallback profile and traits. */
const live = (f: Findings) => {
  const signals = signalsFrom(f, outputFlags(f).filter((x) => x.state === "yes"));
  const cls = fromSignals(signals);
  return pickPatterns({ signals: withTraitSignals(signals, []), profile: cls.profile, traits: cls.traits }).map((p) => p.id);
};

const GITHUB_ONLY: Findings = { github: { found: "Found GitHub profile", hit: false, source: "live", facts: { profiles: ["GitHub"], urls: ["https://github.com/samreid"] } } };
const DEV: Findings = {
  github: { found: "Found: email in commits", hit: true, source: "live", facts: { emails: ["a@b.c"], repos: ["x/y"], urls: ["https://github.com/x"] } },
  hibpTest: { found: "Found: 4 breaches", hit: true, source: "live", facts: { breaches: [{ name: "Canva" }, { name: "Dropbox" }] } },
  leakCheck: { found: "Found: passwords in 3 leaks", hit: true, source: "live", facts: { passwords: true, breaches: [{ name: "Canva" }] } },
  social: { found: "Found: Gravatar", hit: true, source: "live", facts: { profiles: ["Gravatar"], urls: ["https://gravatar.com/x"] } },
};

describe("the poisoned developer tool pattern", () => {
  it("is in the catalogue, flagged new, with both Hacker News reports as sources and dated cases", () => {
    const p = CATALOGUE_BY_ID.get(ID)!;
    expect(p.isNew).toBe(true);
    expect(p.signals).toEqual([
      { signal: "github-profile", weight: 2 }, { signal: "public-commit-email", weight: 2 },
      { signal: "dev-forum-activity", weight: 1 }, { signal: "crypto-activity", weight: 1 },
    ]);
    expect(p.prevalence).toMatchObject({ level: "common", trend: "rising", asOf: "2026-12-22" });
    expect(p.cases.map((c) => [c.url, c.date, c.outlet])).toEqual([[PYMILVUS, "2026-12-22", "The Hacker News"], [ZOTERO, "2026-12-14", "The Hacker News"], [MCP, "2026-12-03", "The Hacker News"]]);
    const byId = new Map(CATALOGUE_SOURCES.map((s) => [s.id, s]));
    expect(p.prevalence.sourceIds.map((id) => byId.get(id)!.url)).toEqual([MCP, PYPI, ZOTERO, PYMILVUS]);
    expect(byId.get("thn-pymilvus-release-2026")!.title).toBe("Hackers Abuse PyMilvus Release Pipeline to Target Cloud and AI Developer Credentials");
    expect(p.cases[0].title).not.toMatch(/[\u2013\u2014]|-/);
    expect(byId.get("thn-zotero-mcp-hijack-2026")!.title).toBe("Official Zotero MCP Server Release Hijacked to Deliver Malware for Windows and macOS");
    expect(p.oneLine).toMatch(/real one taken over/);
    expect(byId.get("thn-fake-mcp-servers-2026")!.title).toBe("Fake MCP Servers on GitHub Target Claude and Cursor Users with Crypto-Stealing Malware");
    expect(byId.get("thn-pypi-devgating-2026")!.title).toBe("8 Malicious PyPI Packages Use Python Dependencies as Keys to Unlock Hidden Malware");
  });

  it("has user copy with a name, three steps, advice and the same sources, without dashes or hyphens, and no old style trigger", () => {
    const p = PATTERNS[ID];
    const raw = fraud.patterns.find((f) => f.id === ID)!;
    expect(raw.status).toBe("new");
    expect(raw.triggeredBy).toEqual({ flags: [], profiles: [], baseline: false });
    expect(p.name).toBe("Poisoned developer tool");
    expect(p.steps).toHaveLength(3);
    expect(p.sources).toEqual([MCP, PYPI, ZOTERO, PYMILVUS]);
    const copy = [p.name, p.oneLine, p.explain, p.advice, ...p.steps].join(" ");
    expect(copy).not.toMatch(/[–—]|-/);
    expect(CATALOGUE_BY_ID.get(ID)!.oneLine).toBe(p.oneLine);
  });

  it("has a scene, a place on /patterns next to the fake coding test, a learn link, further reading and an agent page", () => {
    expect(SCENE_IDS).toContain(ID);
    expect(readFileSync("src/components/pattern-scenes/index.tsx", "utf8")).toContain(`"${ID}": PoisonedDevTools`);
    expect(readFileSync("src/app/patterns/page.tsx", "utf8")).toContain(`"${CI}", "${ID}"`);
    expect(LEARN_KEYS).toContain(ID);
    expect(LEARN[ID].url).toBe(MCP);
    expect(PATTERN_IDS[ID]).toBe(true);
    const reading = PATTERN_RESOURCES[ID];
    expect(reading.length).toBeGreaterThanOrEqual(2);
    expect(reading.length).toBeLessThanOrEqual(4);
    /* 23 Dec 2026: the PyPI packages report left the cases when PyMilvus came first, and moved into further reading. */
    expect(reading.some((r) => r.url === PYPI)).toBe(true);
    const page = patternGuideMarkdown(ID)!;
    expect(page).toContain("# Poisoned developer tool");
    expect(page).toContain(MCP);
    expect(page).toContain(PYPI);
    for (const r of reading) expect(page).toContain(r.url);
    expect(llmsTxt()).toContain(patternGuideUrl(ID));
  });

  it("the scene loops a click on Add server, then the hidden task and the swapped address, with a still final frame", () => {
    const tsx = readFileSync("src/components/pattern-scenes/scenes/web.tsx", "utf8");
    const css = readFileSync("src/components/pattern-scenes/scenes/web.module.css", "utf8");
    for (const line of ["Add server", "Hidden task started", "Before the first tool call", "1.80 ETH sent", "pdHand"]) expect(tsx).toContain(line);
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)[\s\S]*\.pdHand \{ animation: pdHand/);
    expect(css).toMatch(/\.pdTask \{ opacity: 1; \}/);
    expect(css).toMatch(/\.thanks, \.pdSent \{ opacity: 1;/);
  });

  it("an agent page reader is told the person is technical", () => {
    expect(techLevel({ profile: null, flags: [], patterns: [ID] })).toBe("technical");
  });
});

describe("picking the poisoned developer tool pattern", () => {
  it("a developer with only a public GitHub profile gets it, after the fake coding test", () => {
    expect(live(GITHUB_ONLY)).toEqual([CI, ID]);
  });

  it("a commit email and a GitHub profile pick it second, behind the fake coding test", () => {
    const got = pickPatterns({ signals: ["github-profile", "public-commit-email"], profile: "none", traits: ["developer"] }).map((p) => p.id);
    expect(got.slice(0, 2)).toEqual([CI, ID]);
  });

  it("a developer forum and a crypto breach together reach the threshold, though crypto scams usually fill the three places", () => {
    const s = scorePatterns({ signals: ["dev-forum-activity", "crypto-activity"], profile: "none", traits: ["developer"] }).find((x) => x.id === ID)!;
    expect(s.score).toBe(THRESHOLD); /* 1 + 1 signals, 1 developer, 1 for common and rising */
  });

  it("crypto evidence alone, or a developer forum alone, never scores it", () => {
    const p = CATALOGUE_BY_ID.get(ID)!;
    const weight = (s: Signal) => p.signals.find((x) => x.signal === s)!.weight;
    expect(weight("crypto-activity")).toBeLessThan(MIN_SIGNAL);
    expect(weight("dev-forum-activity")).toBeLessThan(MIN_SIGNAL);
    for (const profile of [...CLASS_PROFILES, "none" as const]) {
      for (const signals of [["crypto-activity"], ["dev-forum-activity"]] as Signal[][]) {
        expect(scorePatterns({ signals, profile, traits: ["developer", "crypto-holder"] }).find((x) => x.id === ID)!.score).toBe(0);
      }
    }
  });

  it("people without developer evidence never get it", () => {
    const robert: Findings = {
      hibpTest: { found: "Found: 2 breaches", hit: true, source: "live", facts: { breaches: [{ name: "Canva" }] } },
      leakCheck: { found: "Found: passwords in 2 leaks", hit: true, source: "live", facts: { passwords: true, breaches: [{ name: "Canva" }] } },
    };
    const founder: Findings = { web: { found: "Found: 1 result", hit: false, source: "live", facts: { webResults: [{ title: "Priya Rao - Founder and CEO, Larkspur | LinkedIn", url: "https://example.com/p", status: "confirmed" }] } } };
    expect(live(robert)).not.toContain(ID);
    expect(live(founder)).not.toContain(ID);
    expect(live({})).not.toContain(ID);
  });
});

describe("the fake coding test keeps its place", () => {
  it("weighs no more than the fake coding test on any signal, profile or trait, and sorts after it", () => {
    const p = CATALOGUE_BY_ID.get(ID)!;
    const ci = CATALOGUE_BY_ID.get(CI)!;
    for (const s of p.signals) expect(s.weight).toBeLessThanOrEqual(ci.signals.find((x) => x.signal === s.signal)?.weight ?? -1);
    for (const prof of p.targets.profiles) expect(ci.targets.profiles).toContain(prof);
    for (const t of p.targets.traits) expect(ci.targets.traits).toContain(t);
    expect(PATTERN_CATALOGUE.findIndex((x) => x.id === CI)).toBeLessThan(PATTERN_CATALOGUE.findIndex((x) => x.id === ID));
  });

  it("wherever the fake coding test was picked before, it is still picked, and ranked above the new pattern", () => {
    const pool: Signal[] = ["github-profile", "public-commit-email", "dev-forum-activity", "crypto-activity", "linkedin-presence", "job-change",
      "breach-any", "breach-password", "email-exposed", "stealer-log", "startup-founder"];
    const traitSets: Trait[][] = [[], ["developer"], ["developer", "job-seeker"], ["developer", "crypto-holder"]];
    let checked = 0;
    for (let mask = 1; mask < 1 << pool.length; mask++) {
      const signals = pool.filter((_, i) => mask & (1 << i));
      for (const profile of [...CLASS_PROFILES, "none" as const]) for (const traits of traitSets) {
        const before = pickPatterns({ signals, profile, traits }, { catalogue: WITHOUT }).map((x) => x.id);
        if (!before.includes(CI)) continue;
        const after = pickPatterns({ signals, profile, traits }).map((x) => x.id);
        checked++;
        expect(after.indexOf(CI), `${signals.join("+")} ${profile} ${traits.join(",")}`).toBe(before.indexOf(CI));
        if (after.includes(ID)) expect(after.indexOf(ID)).toBeGreaterThan(after.indexOf(CI));
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it("the developer test persona keeps the same three picks", () => {
    const signals = signalsFrom(DEV, outputFlags(DEV).filter((x) => x.state === "yes"));
    const cls = fromSignals(signals);
    const input = { signals: withTraitSignals(signals, []), profile: cls.profile, traits: cls.traits };
    expect(pickPatterns(input).map((x) => x.id)).toEqual(pickPatterns(input, { catalogue: WITHOUT }).map((x) => x.id));
    expect(pickPatterns(input).map((x) => x.id)).toContain(CI);
  });

  it("no preset report shows it", () => {
    for (const preset of PRESETS) expect(patternsFor({ profile: preset.profile, flags: preset.flags }), preset.name).not.toContain(ID);
  });
});
