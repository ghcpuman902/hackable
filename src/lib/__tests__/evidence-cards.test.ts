/* Cards lead with what the scan found, and a scam pattern's chip only ever sits on the CAUTION card about that scam. */
import { describe, expect, it } from "vitest";
import { foundFacts, foundFor } from "../found-facts";
import type { Findings } from "../pattern-score";
import { PATTERNS } from "../patterns";
import { parseReport } from "../report-md";
import { shownRefs } from "../report-refs";
import { attachSources, type Evidence } from "../report-sources";

const news = PATTERNS["news-hook-phishing"];
const flood = PATTERNS["email-bomb-fake-it-support"];
const picks = [flood, news].map((p) => ({ id: p.id, name: p.name, signals: ["email-exposed" as const] }));
const evidence: Evidence[] = [{ url: "https://manglekuo.com/", label: "manglekuo.com", topic: "web" }];

/* The shape of the bad run: the model cited the second pick's (news phishing) source under the WARNING spam card. */
const MD = [
  "**You are The Public Profile: your email is on your own site.**",
  "Your email is listed on your website[^1].",
  `> [!WARNING]\n> **Spammers harvest your email.** Your email is on manglekuo.com[^1]. Bots copy it into spam lists[^2].`,
  `> [!CAUTION]\n> **Fake helpdesk calls follow spam floods.** A flood of sign up mail hides a real alert[^3], then a caller offers to fix it[^2].`,
  "> [!TIP]\n> **Only accept help you asked for.** Unexpected calls are the scam. Call your helpdesk on the number you already have.",
  "[^1]: [manglekuo.com](https://manglekuo.com/)",
  `[^2]: [News phishing](${news.sources[0]})`,
  `[^3]: [Inbox flood](${flood.sources[0]})`,
].join("\n\n");

const chipsByCard = (md: string) => parseReport(md).blocks.filter((b) => b.kind === "card").map((b) => shownRefs(b.refs).filter((r) => r.internal).map((r) => r.url));

describe("pattern chips", () => {
  it("sit only on the CAUTION card, and only for its own picked pattern", () => {
    const out = attachSources(MD, evidence, picks);
    expect(chipsByCard(out)).toEqual([[], [`/patterns#${flood.id}`], []]);
  });
  it("give the same answer every run", () => {
    expect(attachSources(MD, evidence, picks)).toBe(attachSources(MD, evidence, picks));
  });
  it("keep only the first pattern the CAUTION card cites when nothing was picked", () => {
    const out = attachSources(MD, evidence, []);
    expect(chipsByCard(out)[1]).toEqual([`/patterns#${flood.id}`]);
  });
  it("leave the tip without a finding link its words do not name", () => {
    const tip = parseReport(attachSources(MD, evidence, picks)).blocks.filter((b) => b.kind === "card").at(-1)!;
    expect(tip.refs).toEqual([]);
  });
});

const FINDINGS: Findings = {
  hudsonRock: { found: "Found: 1 infected device", hit: true, source: "live", facts: { devices: ["2025-01-02", "2025-03-14"], lookups: [{ label: "Hudson Rock", url: "https://cavalier.hudsonrock.com/api/json/v2/osint-tools/search-by-email?email=kai%40example.com" }] } },
  hibpTest: { found: "Found: 3 breaches", hit: true, source: "live", facts: { breaches: [{ name: "Canva" }, { name: "Dropbox" }], checked: ["XposedOrNot"], lookups: [{ label: "XposedOrNot", url: "https://api.xposedornot.com/v1/check-email/kai%40example.com" }] } },
  web: { found: "Found: public email", hit: true, source: "live", facts: { publicEmails: [{ email: "kai@example.com", url: "https://example.com/about" }] } },
  social: { found: "Found: Gravatar", hit: true, source: "live", facts: { gravatar: { url: "https://gravatar.com/kai", accounts: [{ label: "X" }] } } },
  linkedin: { found: "x", hit: false, source: "skipped", facts: { urls: ["https://linkedin.com/in/nope"] } },
};

describe("foundFacts", () => {
  const facts = foundFacts(FINDINGS);
  it("says what was found, where, and by which check, from the results alone", () => {
    expect(facts.map((f) => f.text)).toEqual([
      "Hudson Rock lists 2 infected devices for kai@example.com, last seen March 2025.",
      "XposedOrNot lists kai@example.com in breaches at Canva and Dropbox.",
      "kai@example.com is listed on example.com/about.",
      "Your Gravatar profile is public and links to your X account.",
    ]);
    expect(facts[0].url).toContain("hudsonrock.com");
  });
  it("never uses a check that did not run", () => {
    expect(facts.some((f) => f.topic === "linkedin")).toBe(false);
    expect(foundFacts({})).toEqual([]);
  });
  it("match each card to the fact its own words are about", () => {
    expect(foundFor("Spammers harvest your email. kai@example.com sits on example.com for any bot.", ["https://gravatar.com/kai"], facts)?.topic).toBe("web");
    expect(foundFor("Someone may hold your saved logins. A stealer took them from your device.", [], facts)?.topic).toBe("stealer");
    expect(foundFor("Only accept help you asked for.", [], facts)).toBeNull();
  });
});
