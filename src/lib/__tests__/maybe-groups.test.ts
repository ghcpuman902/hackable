import { describe, expect, it } from "vitest";
import { groupMaybes, handleOf, isOwn, maybePage } from "../maybe-groups";
import { maybeYou } from "../found-facts";
import type { Findings } from "../pattern-score";

/* Made-up people only: Sam Field (sfbuilds) and Nora Vale (nvale902), and their invented namesakes. */
const SAM = ["Sam Field"];
const page = (url: string, title = "", content = "") => maybePage({ url, title, content }, SAM);

describe("reading a name only result", () => {
  it("takes role, organisation and place from a LinkedIn headline, and drops a slug that is only the name", () => {
    const p = page("https://uk.linkedin.com/in/sam-field-4a7b9c2", "Sam Field - Product Designer at Acme - London | LinkedIn", "Experience: Acme · Location: London");
    expect(p).toMatchObject({ role: "Product Designer", org: "Acme", place: "London" });
    expect(p.handle).toBeUndefined();
  });
  it("keeps a handle that says more than the name, and never keeps an email or a number", () => {
    const p = page("https://x.com/sfbuilds", "Sam Field (@sfbuilds) / X", "Contact sam@field.example or 07700 900123. Site: samfield.example");
    expect(p.handle).toBe("sfbuilds");
    expect(JSON.stringify(p)).not.toMatch(/@field|07700/);
    expect(p.links).toContain("samfield.example");
  });
  it("reads profile handles from addresses", () => {
    expect(handleOf("https://www.instagram.com/sfbuilds/")).toBe("sfbuilds");
    expect(handleOf("https://x.com/i/status/1")).toBeUndefined();
    expect(handleOf("https://firm.example/sfbuilds")).toBeUndefined();
  });
});

describe("grouping pages into likely people", () => {
  const designer1 = page("https://uk.linkedin.com/in/sam-field-4a7b9c2", "Sam Field - Product Designer at Acme - London | LinkedIn");
  const designer2 = page("https://acme.example/team/sam", "Sam Field - Product Designer at Acme");
  const designer3 = page("https://x.com/samfielddesign", "Sam Field (@samfielddesign)", "Designer at Acme. acme.example");
  const plumber = page("https://fieldplumbing.example/about", "Sam Field - Owner - Field Plumbing", "Plumber in Leeds");
  const plumber2 = page("https://fieldplumbing.example/contact", "Contact - Field Plumbing");
  const footballer = page("https://en.wikipedia.org/wiki/Sam_Field", "Sam Field - Wikipedia", "Sam Field is an English footballer who plays for Rovers.");
  const londoner = page("https://uk.linkedin.com/in/sam-field-99", "Sam Field - Accountant - London | LinkedIn");

  it("puts the same person's pages together and keeps namesakes apart", () => {
    const groups = groupMaybes([designer1, plumber, designer2, footballer, designer3, plumber2, londoner]);
    const sets = groups.map((g) => g.urls.length).sort();
    expect(groups[0].urls).toEqual([designer1.url, designer2.url, designer3.url]);
    expect(groups[0].label).toBe("Product Designer at Acme, London: 3 pages");
    expect(groups.find((g) => g.urls.includes(plumber.url))?.urls).toContain(plumber2.url);
    expect(sets.length).toBe(5 - 1);
  });
  it("never joins two people only because both are in London", () => {
    const groups = groupMaybes([designer1, londoner]);
    expect(groups).toHaveLength(2);
    expect(groups.map((g) => g.label)).toContain("Accountant, London: 1 page");
  });
  it("joins pages that share a handle, or where one links to the other", () => {
    const a = page("https://github.com/nvale902", "nvale902");
    const b = page("https://x.com/nvale902", "Nora Vale (@nvale902)");
    const c = page("https://noravale.example/", "Nora Vale", "");
    const d = { ...page("https://medium.com/@someone", "Nora Vale", ""), links: ["noravale.example"] };
    const groups = groupMaybes([a, b, c, d]);
    expect(groups.find((g) => g.urls.includes(a.url))?.urls).toContain(b.url);
    expect(groups.find((g) => g.urls.includes(c.url))?.urls).toContain(d.url);
  });
  it("labels only from the pages' own facts, and puts pages with nothing to go on in one last row", () => {
    const groups = groupMaybes([designer1, page("https://blog.example/post-1", "A post"), page("https://news.example/story", "Story")]);
    expect(groups.at(-1)).toEqual({ label: "Other pages: 2 pages", urls: ["https://blog.example/post-1", "https://news.example/story"] });
    expect(groups.map((g) => g.label).join(" ")).not.toMatch(/blog\.example|news\.example/);
  });
});

describe("the person's own sites", () => {
  const own = { hosts: ["samfield.example"], repos: ["sfbuilds/fieldnotes"] };
  it("are theirs by host or by a repo of the same name", () => {
    expect(isOwn("https://www.samfield.example/about", own)).toBe(true);
    expect(isOwn("https://fieldnotes.example/", own)).toBe(true);
    expect(isOwn("https://github.com/someone", own)).toBe(false);
    expect(isOwn("https://other.example/", own)).toBe(false);
  });
  it("leave Is this you? altogether", () => {
    const findings = {
      web: { found: "", hit: true, source: "live", facts: {
        publicEmails: [{ email: "hi@samfield.example", url: "https://samfield.example/contact", own: true }],
        maybe: [{ url: "https://samfield.example/blog" }, { url: "https://fieldnotes.example/" }, { url: "https://acme.example/team/sam", role: "Designer", org: "Acme" }] } },
      github: { found: "", hit: true, source: "live", facts: { repos: ["sfbuilds/fieldnotes"] } },
    } as Findings;
    expect(maybeYou(findings)).toEqual([{ label: "Designer at Acme: 1 page", urls: ["https://acme.example/team/sam"] }]);
  });
});
