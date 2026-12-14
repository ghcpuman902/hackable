import { describe, expect, it } from "vitest";
import fraud from "../fraud-patterns.json";
import { CATALOGUE_SOURCES, PATTERN_CATALOGUE, isDeadUrl, urlKey } from "../../data/pattern-catalogue";
import { PATTERN_RESOURCES } from "../../data/pattern-resources";
import { PATTERNS } from "../patterns";

const knownIds = new Set(fraud.patterns.map((p) => p.id));
const profiles = new Set(fraud.profiles);
const sourceIds = new Set(CATALOGUE_SOURCES.map((s) => s.id));

describe("merged pattern catalogue", () => {
  it("covers every pattern in fraud-patterns.json exactly once", () => {
    expect(new Set(PATTERN_CATALOGUE.map((p) => p.id)).size).toBe(PATTERN_CATALOGUE.length);
    expect(PATTERN_CATALOGUE.map((p) => p.id).sort()).toEqual([...knownIds].sort());
  });

  it("every pattern id is known to the app, with a name and a page entry", () => {
    for (const p of PATTERN_CATALOGUE) {
      expect(knownIds.has(p.id)).toBe(true);
      expect(PATTERNS[p.id as keyof typeof PATTERNS]?.name).toBeTruthy();
    }
  });

  it("sources are deduped by url, https, dated and none of them dead", () => {
    expect(sourceIds.size).toBe(CATALOGUE_SOURCES.length);
    expect(new Set(CATALOGUE_SOURCES.map((s) => urlKey(s.url))).size).toBe(CATALOGUE_SOURCES.length);
    for (const s of CATALOGUE_SOURCES) {
      expect(s.url).toMatch(/^https:\/\//);
      expect(s.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(isDeadUrl(s.url)).toBe(false);
    }
  });

  it("every sourceId resolves, every case url is https and live, targets are valid", () => {
    for (const p of PATTERN_CATALOGUE) {
      expect(p.prevalence.sourceIds.length).toBeGreaterThanOrEqual(1);
      for (const id of p.prevalence.sourceIds) expect(sourceIds.has(id)).toBe(true);
      expect(p.cases.length).toBeGreaterThanOrEqual(1);
      for (const c of p.cases) {
        expect(c.url).toMatch(/^https:\/\//);
        expect(isDeadUrl(c.url)).toBe(false);
      }
      for (const prof of p.targets.profiles) expect(profiles.has(prof)).toBe(true);
      expect(p.signals.length).toBeGreaterThan(0);
      expect(p.unfolds.length).toBeGreaterThanOrEqual(3);
      expect(p.unfolds.length).toBeLessThanOrEqual(5);
    }
  });

  it("records the Dec 2026 Hugging Face and GitHub game cheat ClickFix campaign", () => {
    const p = PATTERN_CATALOGUE.find((x) => x.id === "clickfix-fake-captcha")!;
    expect(p.cases.some((c) => c.url === "https://thehackernews.com/2026/12/hackers-flood-hugging-face-and-github.html")).toBe(true);
    expect(p.prevalence.sourceIds).toContain("thn-hf-github-game-cheats-2026");
    expect(p.prevalence.sourceIds).toContain("jfrog-hf-spaces-game-cheats-2026");
    /* asOf moved on to the Lunex case (3 Dec 2026). */
    expect(p.prevalence.asOf >= "2026-12-01").toBe(true);
  });

  it("no pattern holds more than three cases", () => {
    for (const p of PATTERN_CATALOGUE) expect(p.cases.length, p.id).toBeLessThanOrEqual(3);
  });

  /* The 8 Dec 2026 news pass: one case each on four existing patterns. A full pattern dropped its oldest case; the
     dropped case's source stays in the prevalence list and on the card. */
  const DEC8: { id: string; url: string; date: string; outlet: string; sourceId: string; dropped?: string }[] = [
    { id: "clickfix-fake-captcha", url: "https://thehackernews.com/2026/12/lunex-stealer-targets-european.html", date: "2026-12-03", outlet: "The Hacker News", sourceId: "thn-lunex-2026", dropped: "bleeping-clickfix-booking-2025" },
    { id: "news-hook-phishing", url: "https://www.malwarebytes.com/blog/news/2026/11/hackers-trigger-password-resets-in-college-board-breach", date: "2026-11-30", outlet: "Malwarebytes", sourceId: "malwarebytes-college-board-2026", dropped: "register-apt42-2024" },
    { id: "fake-bank-call", url: "https://therecord.media/france-cyberattack-bred-breach", date: "2026-12-03", outlet: "The Record from Recorded Future News", sourceId: "record-bred-breach-2026" },
    { id: "leaked-password-extortion", url: "https://www.malwarebytes.com/blog/data-breaches/2026/12/extortion-gang-emails-lifestance-patients-a-link-to-leaked-data", date: "2026-12-04", outlet: "Malwarebytes", sourceId: "malwarebytes-lifestance-2026", dropped: "sans-sextortion-at-scale-2025" },
  ];
  for (const c of DEC8) {
    it(`records the 8 Dec 2026 news case on ${c.id}, within the three case limit`, () => {
      const p = PATTERN_CATALOGUE.find((x) => x.id === c.id)!;
      /* Newest first: a later news case (Hargreaves Lansdown on fake-bank-call, 10 Dec) may sit above it. */
      expect(p.cases.find((k) => k.url === c.url)).toMatchObject({ url: c.url, date: c.date, outlet: c.outlet });
      expect(p.cases[0].date >= c.date).toBe(true);
      expect(p.cases.length).toBeLessThanOrEqual(3);
      expect(PATTERN_CATALOGUE.filter((x) => x.cases.some((k) => k.url === c.url)).map((x) => x.id)).toEqual([c.id]);
      const src = CATALOGUE_SOURCES.find((s) => s.id === c.sourceId)!;
      expect(src).toMatchObject({ url: c.url, date: c.date, outlet: c.outlet });
      expect(p.prevalence.sourceIds).toContain(c.sourceId);
      expect(p.prevalence.asOf >= c.date).toBe(true);
      expect(fraud.patterns.find((f) => f.id === c.id)!.sources).toContain(c.url);
      if (c.dropped) {
        const old = CATALOGUE_SOURCES.find((s) => s.id === c.dropped)!;
        expect(p.cases.some((k) => k.url === old.url)).toBe(false);
        expect(p.prevalence.sourceIds).toContain(c.dropped);
      }
    });
  }

  /* The 10 Dec 2026 news pass: Hargreaves Lansdown (BBC News, 9 Dec 2026) on the fake bank call. The pattern was full, so
     its oldest case, the FBI IC3 notice of April 2025, left the cases; that notice stays in further reading and the JSON
     sources. */
  it("records the Hargreaves Lansdown breach first on fake-bank-call, within the three case limit", () => {
    const url = "https://www.bbc.co.uk/news/articles/c6vg2zw3z7wqo";
    const p = PATTERN_CATALOGUE.find((x) => x.id === "fake-bank-call")!;
    expect(p.cases[0]).toMatchObject({ url, date: "2026-12-09", outlet: "BBC News" });
    expect(p.cases[0].title).toMatch(/Hargreaves Lansdown/);
    expect(p.cases[0].title).toMatch(/National Insurance numbers/);
    expect(p.cases[0].title).not.toMatch(/chatbot|AI\b|million/i);
    expect(p.cases.length).toBe(3);
    expect(PATTERN_CATALOGUE.filter((x) => x.cases.some((k) => k.url === url)).map((x) => x.id)).toEqual(["fake-bank-call"]);
    expect(CATALOGUE_SOURCES.find((s) => s.id === "bbc-hargreaves-lansdown-2026")).toMatchObject({ url, date: "2026-12-09", outlet: "BBC News", title: "NI numbers and account information stolen in Hargreaves Lansdown cyber-attack" });
    expect(p.prevalence.sourceIds).toContain("bbc-hargreaves-lansdown-2026");
    expect(p.prevalence.asOf).toBe("2026-12-09");
    const json = fraud.patterns.find((f) => f.id === "fake-bank-call")!;
    expect(json.sources).toContain(url);
    const ic3 = "https://www.ic3.gov/PSA/2025/PSA250424";
    expect(p.cases.some((k) => k.url === ic3)).toBe(false);
    expect(json.sources).toContain(ic3);
    expect(PATTERN_RESOURCES["fake-bank-call"].some((r) => r.url === ic3)).toBe(true);
  });

  /* The 11 Dec 2026 news pass: two cases dated 10 Dec 2026. The fake robot check was full, so its oldest case, the
     Microsoft ClickFix analysis of August 2025, left the cases; it stays in the JSON sources and in further reading.
     The stolen login session pattern had one case, so it simply gains a second. */
  const DEC11: { id: string; url: string; date: string; outlet: string; sourceId: string; title: string; count: number }[] = [
    { id: "clickfix-fake-captcha", url: "https://thehackernews.com/2026/12/hackers-turn-opencode-ai-coding-agent.html", date: "2026-12-10", outlet: "The Hacker News", sourceId: "thn-opencode-clickfix-2026", title: "Hackers Turn OpenCode AI Coding Agent Into an Attack Tool Using Fake CAPTCHAs", count: 3 },
    { id: "pass-the-cookie", url: "https://www.malwarebytes.com/blog/threat-intel/2026/12/new-mac-malware-hides-your-browser-from-you-while-hackers-use-it", date: "2026-12-10", outlet: "Malwarebytes", sourceId: "malwarebytes-lawfulrat-2026", title: "New Mac malware hides your browser from you while hackers use it", count: 2 },
  ];
  for (const c of DEC11) {
    it(`records the 10 Dec 2026 news case first on ${c.id}, within the three case limit`, () => {
      const p = PATTERN_CATALOGUE.find((x) => x.id === c.id)!;
      expect(p.cases[0]).toMatchObject({ url: c.url, date: c.date, outlet: c.outlet });
      expect(p.cases.length).toBe(c.count);
      expect(PATTERN_CATALOGUE.filter((x) => x.cases.some((k) => k.url === c.url)).map((x) => x.id)).toEqual([c.id]);
      expect(CATALOGUE_SOURCES.find((s) => s.id === c.sourceId)).toMatchObject({ url: c.url, date: c.date, outlet: c.outlet, title: c.title });
      expect(p.prevalence.sourceIds).toContain(c.sourceId);
      expect(p.prevalence.asOf).toBe(c.date);
      expect(fraud.patterns.find((f) => f.id === c.id)!.sources).toContain(c.url);
      expect(`${p.cases[0].title}`).not.toMatch(/[\u2013\u2014]/);
    });
  }

  it("keeps the Microsoft ClickFix analysis in further reading after it left the fake robot check cases", () => {
    const url = "https://www.microsoft.com/en-us/security/blog/2025/08/21/think-before-you-clickfix-analyzing-the-clickfix-social-engineering-technique/";
    const p = PATTERN_CATALOGUE.find((x) => x.id === "clickfix-fake-captcha")!;
    expect(p.cases.some((k) => k.url === url)).toBe(false);
    expect(p.prevalence.sourceIds).toContain("microsoft-clickfix-2025");
    expect(fraud.patterns.find((f) => f.id === "clickfix-fake-captcha")!.sources).toContain(url);
    expect(PATTERN_RESOURCES["clickfix-fake-captcha"].some((r) => r.url === url)).toBe(true);
  });

  /* The 14 Dec 2026 news pass: a case dated 11 Dec 2026 and one dated 12 Dec 2026. The fake booking or visa pattern was
     full, so its oldest case, the Malwarebytes Booking.com piece of June 2025, left the cases; it stays in the prevalence
     list and in further reading. "Same username everywhere" is a scan flag and not a pattern, so the EVE Online breach,
     which links characters to one real person, goes on doxxing and swatting. */
  const DEC14: { id: string; url: string; date: string; outlet: string; sourceId: string; title: string; count: number }[] = [
    { id: "fake-booking-or-visa", url: "https://www.bleepingcomputer.com/news/security/ryanair-data-breach-at-payment-provider-impacts-500-000-passengers/", date: "2026-12-11", outlet: "BleepingComputer", sourceId: "bleeping-ryanair-2026", title: "Ryanair data breach at payment provider impacts 500,000 passengers", count: 3 },
    { id: "doxxing-swatting", url: "https://www.bleepingcomputer.com/news/security/eve-online-data-breach-exposes-players-real-world-identities/", date: "2026-12-12", outlet: "BleepingComputer", sourceId: "bleeping-eve-online-2026", title: "EVE Online data breach exposes players' real-world identities", count: 3 },
  ];
  for (const c of DEC14) {
    it(`records the ${c.date} news case first on ${c.id}, within the three case limit`, () => {
      const p = PATTERN_CATALOGUE.find((x) => x.id === c.id)!;
      expect(p.cases[0]).toMatchObject({ url: c.url, date: c.date, outlet: c.outlet });
      expect(p.cases.length).toBe(c.count);
      expect(PATTERN_CATALOGUE.filter((x) => x.cases.some((k) => k.url === c.url)).map((x) => x.id)).toEqual([c.id]);
      expect(CATALOGUE_SOURCES.find((s) => s.id === c.sourceId)).toMatchObject({ url: c.url, date: c.date, outlet: c.outlet, title: c.title });
      expect(p.prevalence.sourceIds).toContain(c.sourceId);
      expect(p.prevalence.asOf).toBe(c.date);
      expect(fraud.patterns.find((f) => f.id === c.id)!.sources).toContain(c.url);
      expect(`${p.cases[0].title}`).not.toMatch(/[\u2013\u2014]/);
    });
  }

  it("keeps the Booking.com Malwarebytes piece in further reading after it left the fake booking or visa cases", () => {
    const caseUrl = "https://www.malwarebytes.com/it/blog/news/2025/06/booking-com-abused-by-cybercriminals-to-steal-from-travelers";
    const readingUrl = "https://www.malwarebytes.com/blog/news/2025/06/booking-com-abused-by-cybercriminals-to-steal-from-travelers";
    const p = PATTERN_CATALOGUE.find((x) => x.id === "fake-booking-or-visa")!;
    expect(p.cases.some((k) => k.url === caseUrl)).toBe(false);
    expect(p.prevalence.sourceIds).toContain("malwarebytes-booking-2025");
    expect(PATTERN_RESOURCES["fake-booking-or-visa"].some((r) => r.url === readingUrl)).toBe(true);
  });

  /* The NCSC SIM swap blog (8 Dec 2026) is an official source, not a case: it backs the card, the prevalence list and
     further reading, and the three SIM swap cases stay as they were. */
  it("lists the NCSC SIM swap blog as a source on sim-swap without touching its cases", () => {
    const url = "https://www.ncsc.gov.uk/blogs/sim-swap-fraud-how-criminals-use-phone-numbers-to-access-your-online-accounts";
    const p = PATTERN_CATALOGUE.find((x) => x.id === "sim-swap")!;
    expect(CATALOGUE_SOURCES.find((s) => s.id === "ncsc-sim-swap-2026")).toMatchObject({ url, outlet: "NCSC", date: "2026-12-08", title: "SIM swap fraud: how criminals use phone numbers to access your online accounts" });
    expect(p.prevalence.sourceIds).toContain("ncsc-sim-swap-2026");
    expect(p.cases.map((c) => c.outlet)).toEqual(["Cifas", "Which?", "Which?"]);
    expect(fraud.patterns.find((f) => f.id === "sim-swap")!.sources).toContain(url);
    expect(PATTERN_RESOURCES["sim-swap"][0]).toMatchObject({ outlet: "NCSC", url });
  });

  it("the source titles for the 8 Dec 2026 cases are the articles' own", () => {
    const title = (id: string) => CATALOGUE_SOURCES.find((s) => s.id === id)!.title;
    expect(title("thn-lunex-2026")).toBe("Lunex Stealer Targets European Hospitality Firms With Fake Google Translate Extension");
    expect(title("malwarebytes-college-board-2026")).toBe("Hackers trigger password resets in College Board breach");
    expect(title("record-bred-breach-2026")).toBe("Cyberattack on French bank BRED exposes customer data, disrupts transactions");
    expect(title("malwarebytes-lifestance-2026")).toBe("Extortion gang emails LifeStance patients a link to leaked data");
  });

  it("records the Dec 2026 Protopterus spear phishing case on state-spearphishing, within the three case limit", () => {
    const p = PATTERN_CATALOGUE.find((x) => x.id === "state-spearphishing")!;
    const url = "https://thehackernews.com/2026/12/new-protopterus-windows-spyware-found.html";
    expect(p.cases[0].url).toBe(url);
    expect(p.cases.length).toBeLessThanOrEqual(3);
    /* The oldest case (Star Blizzard, Jan 2025) made room for it; its source stays in the prevalence list and on the card. */
    expect(p.cases.some((c) => c.url.includes("star-blizzard"))).toBe(false);
    expect(p.prevalence.sourceIds).toEqual(expect.arrayContaining(["thn-protopterus-2026", "microsoft-star-blizzard-2025"]));
    expect(p.prevalence.asOf).toBe("2026-12-01");
    expect(p.channels).toContain("facebook");
    expect(fraud.patterns.find((f) => f.id === "state-spearphishing")!.sources).toContain(url);
  });

  it("a new pattern has at least two working sources and is on /patterns", () => {
    for (const p of PATTERN_CATALOGUE.filter((x) => x.isNew)) {
      expect(p.prevalence.sourceIds.length).toBeGreaterThanOrEqual(2);
      expect(fraud.patterns.find((f) => f.id === p.id)!.sources.length).toBeGreaterThanOrEqual(2);
    }
  });
});
