/* Synthetic people only (Sam Field, Nora Vale): the most serious finding drives the tip and the one step, third party
   pages are never named, an all clear says what was found, and name only results stay out of the cards. */
import { describe, expect, it } from "vitest";
import { MockLanguageModelV4 } from "ai/test";
import { clearFacts, firstStep, foundFacts, maybeYou, topFact, type FoundFact } from "../found-facts";
import { guardReport } from "../report-guard";
import { withoutMaybes } from "../live-report";
import { nameOnly } from "../verify-web";
import { formatFindingsDetailed, retryNote } from "../format-findings";
import { factsFrom } from "../findings";
import type { Findings } from "../pattern-score";

const fact = (topic: FoundFact["topic"], extra: Partial<FoundFact> = {}): FoundFact => ({ topic, url: "https://example.com/", text: "", keys: [], ...extra });

describe("the most serious finding", () => {
  it("ranks a stealer log over a breach over commits over a page over a profile", () => {
    expect(topFact([fact("linkedin"), fact("web"), fact("breach"), fact("github")])?.topic).toBe("breach");
    expect(topFact([fact("breach"), fact("stealer")])?.topic).toBe("stealer");
    expect(topFact([fact("gravatar"), fact("web")])?.topic).toBe("web");
    expect(topFact([])).toBeNull();
  });
  it("writes one step from that finding's own values", () => {
    expect(firstStep(fact("breach", { email: "sam@example.com" }))).toContain("sam@example.com");
    expect(firstStep(fact("web", { email: "sam@example.com", url: "https://samfield.dev/", own: true }))).toBe("Swap sam@example.com on samfield.dev for a contact form.");
    expect(firstStep(fact("web", { email: "sam@example.com", url: "https://otherblog.example/", own: false }))).not.toContain("otherblog");
    expect(firstStep(fact("linkedin"))).toBeNull();
  });
});

const card = (type: string, body: string) => `> [!${type}]\n> ${body}`;
const md = (...cards: string[]) => ["**You are The Open Builder:** you share a lot.", ...cards].join("\n\n") + "\n";

describe("the tip follows the most serious finding", () => {
  const breach = fact("breach", { email: "sam@example.com", label: "LeakCheck" });
  it("replaces a tip about something lesser", () => {
    const out = guardReport(md(card("WARNING", "**Old passwords open other accounts.** LeakCheck lists sam@example.com in 11 breaches."),
      card("TIP", "**Keep your email out of commits.** Your email is in commits. Turn on the private email setting.")), { leaks: true, top: breach });
    expect(out).toContain("Give every site its own password.");
    expect(out).toContain("LeakCheck lists sam@example.com");
    expect(out).not.toContain("Keep your email out of commits");
  });
  it("treats a commit tip that says the email leaks as a commit tip", () => {
    const out = guardReport(md(card("TIP", "**Keep your email out of commits.** Your email leaks from commits to bots. Turn on the private email setting.")), { leaks: true, top: breach });
    expect(out).toContain("Give every site its own password.");
  });
  it("keeps a tip that is already about it", () => {
    const tip = card("TIP", "**One password per site.** Your password from the breach opens other sites. Change it in Bitwarden.");
    expect(guardReport(md(tip), { leaks: true, top: breach })).toContain("One password per site.");
  });
  it("never names a page that is not theirs, in any spelling, but keeps the email and the footnote link", () => {
    const out = guardReport(md(card("CAUTION", "**A message could quote your work.** A scammer sees your email on OtherBlog's site and on otherblog.com/about, then writes to sam@otherblog.com.[^1]"),
      "[^1]: [otherblog.com](https://otherblog.com/about)"), { leaks: false, otherSites: ["otherblog.com"] });
    expect(out).toContain("on a public web page and on a public web page");
    expect(out).toContain("sam@otherblog.com");
    expect(out).toContain("[^1]: [otherblog.com](https://otherblog.com/about)");
  });
});

describe("found facts for an address on someone else's page", () => {
  it("says a public web page and keeps the link", () => {
    const f = foundFacts({ web: { found: "", hit: true, source: "live", facts: { publicEmails: [{ email: "sam@example.com", url: "https://otherblog.example/post", own: false }] } } } as Findings);
    expect(f[0]).toMatchObject({ text: "sam@example.com is listed on a public web page.", label: "Public web page", url: "https://otherblog.example/post", own: false });
  });
});

describe("an all clear says what the scan found", () => {
  const findings = {
    github: { found: "", hit: false, source: "live", facts: { profiles: ["GitHub"], urls: ["https://github.com/sfbuilds"] } },
    forum: { found: "", hit: false, source: "live", facts: { profiles: ["Hacker News"], urls: ["https://news.ycombinator.com/user?id=sfbuilds"] } },
    hudsonRock: { found: "", hit: false, source: "live" },
    hibpTest: { found: "", hit: false, source: "skipped" },
    leakCheck: { found: "", hit: false, source: "skipped" },
    web: { found: "", hit: false, source: "live", facts: { results: 2, urls: ["https://x.com/sfbuilds"], maybe: [{ url: "https://linkedin.com/in/sam-field-123" }] } },
  } as unknown as Findings;
  it("lists the profiles with their pages and real counts", () => {
    expect(clearFacts(findings)).toEqual({
      profiles: [{ label: "GitHub", url: "https://github.com/sfbuilds" }, { label: "Hacker News", url: "https://news.ycombinator.com/user?id=sfbuilds" }, { label: "X", url: "https://x.com/sfbuilds" }],
      clean: ["Hudson Rock"], unchecked: ["XposedOrNot", "LeakCheck"], pages: 2,
    });
  });
  it("names the X account behind a post", () => {
    expect(clearFacts({ web: { found: "", hit: false, source: "live", facts: { urls: ["https://x.com/sfbuilds/status/123?lang=en"] } } } as Findings).profiles).toMatchObject([{ label: "X", url: "https://x.com/sfbuilds" }]);
  });
  it("offers name only results as links, and never to the model", () => {
    expect(maybeYou(findings)).toMatchObject([{ label: "Nothing on this page says who it is: 1 page", urls: ["https://linkedin.com/in/sam-field-123"] }]);
    expect(JSON.stringify(withoutMaybes(findings))).not.toContain("sam-field-123");
  });
});

describe("name only web results", () => {
  const ids = { names: ["Nora Vale"], handles: ["nvale902"] };
  it("are kept apart when only the name matches", () => {
    expect(nameOnly({ title: "Nora Vale, accountant", url: "https://firm.example/nora" }, ids)).toBe(true);
    expect(nameOnly({ title: "Nora Vale (@nvale902)", url: "https://x.example/nvale902" }, ids)).toBe(false);
    expect(nameOnly({ title: "Something else", url: "https://a.example" }, ids)).toBe(false);
  });
});

describe("pass two retries once with the failed check", () => {
  const MD = md(card("WARNING", "**Old passwords open other accounts.** LeakCheck lists sam@example.com in 11 breaches."),
    card("TIP", "**One password per site.** The breach password opens other sites. Change it in Bitwarden."));
  const facts = factsFrom(MD);
  const answer = (headline: string) => ({ findings: facts.cards.map((c) => ({ severity: c.type === "TIP" ? "tip" : "medium", headline, detail: "LeakCheck shows your email in old breaches. Bots try those passwords elsewhere.", sourceIds: [] })) });
  const reply = (o: unknown) => ({ content: [{ type: "text", text: JSON.stringify(o) }], finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } }, warnings: [] });
  it("passes on the second try and says why the first failed", async () => {
    const prompts: string[] = [];
    const model = new MockLanguageModelV4({ doGenerate: async (o: { prompt: unknown }) => {
      prompts.push(JSON.stringify(o.prompt));
      return reply(prompts.length === 1 ? answer("one two three four five six seven eight nine ten eleven") : answer("Old passwords open other accounts"));
    } } as never);
    const r = await formatFindingsDetailed(MD, model);
    expect(r.findings?.length).toBe(2);
    expect(r.why).toMatch(/^ok in \d+ms after check length 0/);
    expect(prompts[1]).toContain("failed a check on card 1");
  });
  it("does not retry after a timeout", async () => {
    let calls = 0;
    const model = new MockLanguageModelV4({ doGenerate: async () => { calls++; const e = new Error("The operation timed out."); e.name = "TimeoutError"; throw e; } } as never);
    const r = await formatFindingsDetailed(MD + "\n", model);
    expect(r.findings).toBeNull();
    expect(r.why).toMatch(/^fallback timeout/);
    expect(calls).toBe(1);
  });
  it("names the fix for each kind of check", () => {
    expect(retryNote("caps 2")).toContain("card 3");
    expect(retryNote("number 0")).toContain("numbers");
  });
});

describe("whose page an address is on", () => {
  it("counts a profile page named after a handle as theirs, and a stranger's site as not", async () => {
    const { pickPublicEmails } = await import("../public-email");
    const sam = { names: ["Sam Field"], handles: ["sfbuilds"] };
    expect(pickPublicEmails([{ url: "https://github.com/SFBuilds", text: "sfbuilds@proton.me" }], sam)[0].own).toBe(true);
    expect(pickPublicEmails([{ url: "https://otherblog.example/post", text: "sfbuilds@proton.me" }], sam)[0].own).toBe(false);
  });
  it("never offers a people search page as Is this you?", () => {
    expect(maybeYou({ web: { found: "", hit: false, source: "live", facts: { maybe: [{ url: "https://rocketreach.co/sam-field" }, { url: "https://firm.example/sam" }] } } } as Findings).flatMap((g) => g.urls)).toEqual(["https://firm.example/sam"]);
  });
});

describe("a commit in someone else's repo", () => {
  it("is theirs as a commit, but the repo owner is named nowhere", async () => {
    const { pickPublicEmails } = await import("../public-email");
    const sam = { names: ["Sam Field"], handles: ["sfbuilds"] };
    const [e] = pickPublicEmails([{ url: "https://github.com/OtherDev/site/commit/abc", text: "sfbuilds@proton.me", weight: 1 }], sam);
    expect(e.own).toBe(false);
    const f = foundFacts({ web: { found: "", hit: true, source: "live", facts: { publicEmails: [e] } } } as Findings);
    expect(f[0].text).toBe("sfbuilds@proton.me is in a public commit on GitHub.");
    const out = guardReport(md("Your email is in a commit at github.com/OtherDev/site and on OtherDev's site.[^1]", card("TIP", "**One password per site.** Your password. Change it."), "[^1]: [Commit](https://github.com/OtherDev/site/commit/abc)"), { leaks: false, otherOwners: ["OtherDev"] });
    expect(out).toContain("a commit at another person's GitHub repo and on another person's GitHub repo");
    expect(out).toContain("(https://github.com/OtherDev/site/commit/abc)");
  });
});
