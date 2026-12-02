import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CATALOGUE_BY_ID, CATALOGUE_SOURCES, type Signal } from "../../data/pattern-catalogue";
import fraud from "../fraud-patterns.json";
import { LEARN } from "../learn";
import { PATTERNS, patternsFor } from "../patterns";
import { MIN_SIGNAL, THRESHOLD, MAX_PICKS, pickPatterns, scorePatterns, signalsFrom, withTraitSignals, CLASS_PROFILES, TRAITS, type Findings } from "../pattern-score";
import { PRESETS } from "../presets";
import { outputFlags } from "../flags";

const ID = "fake-investor-crypto-collateral";
const IC3 = "https://www.ic3.gov/PSA/2026/PSA261201";
const RECORD = "https://therecord.media/tech-startup-founders-crypto-scam-fbi-warning";
const SIGNAL_VOCAB: Signal[] = ["public-commit-email", "github-profile", "breach-any", "breach-password", "breach-travel", "breach-marketplace", "stealer-log", "gravatar", "linkedin-presence", "same-username-many-sites", "news-mentions", "public-role", "crypto-activity", "phone-exposed", "address-exposed", "job-change", "large-following", "dev-forum-activity", "email-exposed"];

const web = (title: string, status: "confirmed" | "possible" = "confirmed"): Findings => ({
  web: { found: "Found: 1 result", hit: false, source: "live", facts: status === "confirmed" ? { webResults: [{ title, url: "https://example.com/p", status }] } : { possibleWebResults: [{ title, url: "https://example.com/p", status }] } },
});
const ids = (f: Findings, flags = outputFlags(f).filter((x) => x.state === "yes"), extra: { profile?: Parameters<typeof pickPatterns>[0]["profile"]; traits?: Parameters<typeof pickPatterns>[0]["traits"] } = {}) =>
  pickPatterns({ signals: withTraitSignals(signalsFrom(f, flags), []), ...extra }).map((p) => p.id);

const FOUNDER_ONLY: Findings = web("Priya Rao - Founder and CEO, Larkspur | LinkedIn");
const FOUNDER_PERSONA: Findings = {
  ...FOUNDER_ONLY,
  github: { found: "Found GitHub profile", hit: false, source: "live", facts: { profiles: ["GitHub"], urls: ["https://github.com/priyarao"] } },
};

describe("the fake investor pattern", () => {
  it("is in the catalogue, flagged new, with the FBI notice and The Record as sources and cases", () => {
    const p = CATALOGUE_BY_ID.get(ID)!;
    expect(p.isNew).toBe(true);
    expect(p.signals).toEqual([{ signal: "startup-founder", weight: 3 }, { signal: "crypto-activity", weight: 1 }]);
    expect(p.prevalence).toMatchObject({ level: "emerging", trend: "rising", asOf: "2026-12-01" });
    expect(p.cases.map((c) => c.url)).toEqual([IC3, RECORD]);
    expect(p.prevalence.sourceIds).toEqual(["ic3-fake-vc-crypto-2026", "record-fake-vc-crypto-2026"]);
    const urls = new Map(CATALOGUE_SOURCES.map((s) => [s.id, s.url]));
    expect(p.prevalence.sourceIds.map((id) => urls.get(id))).toEqual([IC3, RECORD]);
  });

  it("has user copy in fraud-patterns.json with a name, steps, advice and the same sources, and no dashes or hyphens", () => {
    const p = PATTERNS[ID];
    expect(fraud.patterns.at(-1)!.status).toBe("new");
    expect(p.steps).toHaveLength(3);
    expect(p.sources).toEqual([IC3, RECORD]);
    const copy = [p.name, p.oneLine, p.explain, p.advice, ...p.steps].join(" ");
    expect(copy).not.toMatch(/[\u2013\u2014]|-/);
    expect(copy).toMatch(/10%/);
    expect(fraud.patterns.at(-1)!.id).toBe(ID);
  });

  it("has a scene, a place on /patterns and a learn link", () => {
    expect(readFileSync("src/components/pattern-scenes/index.tsx", "utf8")).toContain(`"${ID}": FakeInvestor`);
    expect(readFileSync("src/app/patterns/page.tsx", "utf8")).toContain(`"${ID}"`);
    expect(LEARN[ID].url).toBe(IC3);
  });
});

describe("the startup-founder signal", () => {
  it("fires on a confirmed web result that names the person as a founder or co-founder", () => {
    expect(signalsFrom(web("Priya Rao - Founder and CEO, Larkspur | LinkedIn"))).toContain("startup-founder");
    expect(signalsFrom(web("Sam Reid, co-founder of Tidewell"))).toContain("startup-founder");
    expect(signalsFrom(web("Sam Reid, Cofounder at Tidewell"))).toContain("startup-founder");
  });

  it("fires on the person's own public Gravatar bio", () => {
    const social: Findings = { social: { found: "Found: Gravatar", hit: true, source: "live", facts: { profiles: ["Gravatar"], gravatar: { bio: "Building Larkspur. Founder.", accounts: [] } } } };
    expect(signalsFrom(social)).toContain("startup-founder");
  });

  it("does not fire on ordinary people, or on a namesake's possible result", () => {
    expect(signalsFrom(web("Priya Rao | LinkedIn"))).not.toContain("startup-founder");
    expect(signalsFrom(web("Priya Rao, Staff Engineer at Larkspur"))).not.toContain("startup-founder");
    expect(signalsFrom(web("Priya Rao at Founders Fund"))).not.toContain("startup-founder");
    expect(signalsFrom(web("A founder-friendly fund"))).not.toContain("startup-founder");
    expect(signalsFrom(web("Priya Rao, Founder and CEO", "possible"))).not.toContain("startup-founder");
    expect(signalsFrom({ web: { found: "x", hit: false, source: "skipped", facts: { webResults: [{ title: "Founder", url: "https://example.com", status: "confirmed" }] } } })).toEqual([]);
    expect(signalsFrom({ social: { found: "Found: Gravatar", hit: true, source: "live", facts: { profiles: ["Gravatar"], gravatar: { bio: "Cyclist and baker", accounts: [] } } } })).not.toContain("startup-founder");
  });
});

describe("picking the fake investor pattern", () => {
  it("a founder with nothing else found gets it, and only it", () => {
    expect(ids(FOUNDER_ONLY)).toEqual([ID]);
    /* A public GitHub profile also picks the fake recruiter pattern, as it did before; the new one sits beside it. */
    expect(ids(FOUNDER_PERSONA)).toEqual(["contagious-interview", ID]);
    const s = scorePatterns({ signals: signalsFrom(FOUNDER_ONLY) }).find((x) => x.id === ID)!;
    expect(s.score).toBe(THRESHOLD); /* 3 for the signal, 1 for emerging and rising */
  });

  it("a founder with other findings keeps at most three picks, and the new pattern is among them", () => {
    const f: Findings = {
      ...FOUNDER_PERSONA,
      hibpTest: { found: "Found: 2 breaches", hit: true, source: "live", facts: { breaches: [{ name: "Coinbase" }, { name: "Canva" }] } },
      leakCheck: { found: "Found: passwords in 2 leaks", hit: true, source: "live", facts: { passwords: true, breaches: [{ name: "Canva" }] } },
    };
    const flags = outputFlags(f).filter((x) => x.state === "yes");
    const got = pickPatterns({ signals: signalsFrom(f, flags), profile: "high-value-individual", traits: ["executive", "small-business"] });
    expect(got.length).toBeLessThanOrEqual(MAX_PICKS);
    expect(got.map((p) => p.id)).toContain(ID);
  });

  it("without the founder signal it never scores, whatever else is found, whichever profile or traits", () => {
    const p = CATALOGUE_BY_ID.get(ID)!;
    const others = p.signals.filter((s) => s.signal !== "startup-founder").reduce((a, s) => a + s.weight, 0);
    expect(others).toBeLessThan(MIN_SIGNAL);
    const signals = SIGNAL_VOCAB;
    for (const profile of [...CLASS_PROFILES, "none" as const]) {
      const s = scorePatterns({ signals, profile, traits: [...TRAITS] }).find((x) => x.id === ID)!;
      expect(s.score).toBe(0);
    }
  });

  it("does not turn up for the other test personas", () => {
    const dev: Findings = {
      github: { found: "Found: email in commits", hit: true, source: "live", facts: { emails: ["a@b.c"], repos: ["x/y"], urls: ["https://github.com/x"] } },
      hibpTest: { found: "Found: 4 breaches", hit: true, source: "live", facts: { breaches: [{ name: "Canva" }, { name: "Dropbox" }] } },
      leakCheck: { found: "Found: passwords in 3 leaks", hit: true, source: "live", facts: { passwords: true, breaches: [{ name: "Canva" }] } },
      social: { found: "Found: Gravatar", hit: true, source: "live", facts: { profiles: ["Gravatar"], urls: ["https://gravatar.com/x"] } },
    };
    const kai: Findings = {
      ...dev,
      hibpTest: { found: "Found: 4 breaches", hit: true, source: "live", facts: { breaches: [{ name: "Binance" }, { name: "Ledger" }] } },
      hudsonRock: { found: "Found: wallet logins", hit: true, source: "live", facts: { devices: ["2025-03-14"] } },
    };
    const robert: Findings = {
      hibpTest: { found: "Found: 2 breaches", hit: true, source: "live", facts: { breaches: [{ name: "Canva" }] } },
      leakCheck: { found: "Found: passwords in 2 leaks", hit: true, source: "live", facts: { passwords: true, breaches: [{ name: "Canva" }] } },
    };
    for (const [f, extra] of [[dev, { traits: ["developer"] }], [kai, { profile: "crypto-worker", traits: ["developer", "crypto-holder"] }], [robert, {}], [{}, { profile: "high-value-individual", traits: ["executive"] }]] as const) {
      expect(ids(f, undefined, extra as never)).not.toContain(ID);
    }
  });

  it("no preset report shows it", () => {
    for (const preset of PRESETS) expect(patternsFor({ profile: preset.profile, flags: preset.flags }), preset.name).not.toContain(ID);
  });
});
