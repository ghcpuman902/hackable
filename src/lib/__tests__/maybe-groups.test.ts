import { describe, expect, it } from "vitest";
import { groupMaybes, handleOf, isOwn, linksIn, maybePage, SHORT_LABELS, shortRole } from "../maybe-groups";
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
    expect(groups[0].label).toBe(SHORT_LABELS ? "Product Designer, London: 3 pages" : "Product Designer at Acme, London: 3 pages");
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
    expect(groups.at(-1)).toMatchObject({ label: "Other pages: 2 pages", urls: ["https://blog.example/post-1", "https://news.example/story"] });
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
  it("include a site named in the bio of one of their confirmed profiles", () => {
    const bio = linksIn("design engineer. writing a book at fieldnotesbook.example prev: @acme", "typefully.com");
    expect(isOwn("https://www.fieldnotesbook.example", { hosts: bio, repos: [] })).toBe(true);
  });
  it("leave Is this you? altogether", () => {
    const findings = {
      web: { found: "", hit: true, source: "live", facts: {
        publicEmails: [{ email: "hi@samfield.example", url: "https://samfield.example/contact", own: true }],
        maybe: [{ url: "https://samfield.example/blog" }, { url: "https://fieldnotes.example/" }, { url: "https://acme.example/team/sam", role: "Designer", org: "Acme" }] } },
      github: { found: "", hit: true, source: "live", facts: { repos: ["sfbuilds/fieldnotes"] } },
    } as Findings;
    expect(maybeYou(findings)).toMatchObject([{ label: SHORT_LABELS ? "Designer: 1 page" : "Designer at Acme: 1 page", urls: ["https://acme.example/team/sam"] }]);
  });
});

describe("snippet shapes seen in search results", () => {
  it("reads a profile snippet's Headline and Location, and never takes time in a role for an employer", () => {
    const p = page("https://linkedin.com/in/sam-field-88a1", "Sam Field", "# Sam Field\nHeadline: Insurance Consultant @Brightline\nLocation: Northampton, England, United Kingdom\nExperience: 2 years 6 months");
    expect(p).toMatchObject({ role: "Insurance Consultant", org: "Brightline", place: "Northampton" });
    expect(JSON.stringify({ role: p.role, org: p.org })).not.toContain("years");
  });
  it("reads 'is a role at an organisation' from a bio, but not a town merely named in it", () => {
    const p = page("https://team.example/sam", "Sam Field - Team", "Sam Field is Head of Sales for Harbour Homes, the region's biggest builder. Born near Leeds, he moved to Bristol later.");
    expect(p).toMatchObject({ role: "Head of Sales", org: "Harbour Homes" });
    expect(p.place).toBeUndefined();
  });
  it("puts encyclopaedia pages about one historical namesake together by the year he died", () => {
    const a = page("https://encyclo.example/sam-field", "Sam Field", "Field, Sam (1850–1919). Rope maker.");
    const b = page("https://quotes.example/sam-field", "Sam Field quotes", "Sam Field died on 2 May 1919.");
    const c = page("https://news.example/sam-field-today", "Sam Field", "Sam Field opened a cafe.");
    const groups = groupMaybes([a, c, b]);
    expect(groups[0]).toMatchObject({ label: "Died 1919: 2 pages", urls: [a.url, b.url] });
  });
  it("puts a links page together with the site its address names", () => {
    const a = page("https://fieldnotesbook.example/", "Field Notes");
    const b = page("https://friend.example/links/sam-field-fieldnotesbook", "Links");
    expect(groupMaybes([a, b])[0].urls).toEqual([a.url, b.url]);
  });
  it("never joins a profile to a site only because the site is a first name", () => {
    const a = page("https://linkedin.com/in/samuel-field-35a2", "Samuel Field", "Location: Leeds");
    const b = page("https://www.samuel.example/links/sam-field-books", "Links", "Location: Paris");
    expect(groupMaybes([a, b])).toHaveLength(2);
  });
  it("can cut a role to its first few words", () => {
    expect(shortRole("Vice President of Sales and Marketing")).toBe("Vice President");
    expect(shortRole("Trade Unionist, Socialist, Activist")).toBe("Trade Unionist");
    expect(shortRole("Regional State Policy Manager for the Southeast")).toBe("Regional State Policy Manager");
    expect(shortRole("Chief Executive Officer Board Member")).toBe("Chief Executive Officer Board");
  });
  it("starts a label with a capital", () => {
    expect(groupMaybes([page("https://v.example/a", "Talk", "Sam Field is a design engineer at Acme.")])[0].label).toBe(SHORT_LABELS ? "Design engineer: 1 page" : "Design engineer at Acme: 1 page");
  });
  it("keeps an employer to its name, without the rest of the sentence", () => {
    expect(page("https://x.example/a", "Sam Field - Director at Harbour Homes, Board Adviser").org).toBe("Harbour Homes");
  });
  it("never reads a club name as where someone lives, or a headline about them as their role", () => {
    const p = page("https://paper.example/sport/sam-field", "Ex-Leeds United man Sam Field becomes head of year at local school");
    expect(p.place).toBeUndefined();
    expect(p.role).toBeUndefined();
  });
});

describe("page titles on the pills", () => {
  it("drop the site's own name, which the icon already shows", async () => {
    const { cleanTitle } = await import("../maybe-groups");
    expect(cleanTitle("Sam Field - Product Designer at Acme - London | LinkedIn", "https://uk.linkedin.com/in/sam-field-1")).toBe("Sam Field · Product Designer at Acme · London");
    expect(cleanTitle("Sam Field - Wikipedia", "https://en.wikipedia.org/wiki/Sam_Field")).toBe("Sam Field");
    expect(cleanTitle("Sam Field (@sfbuilds) / X", "https://x.com/sfbuilds")).toBe("Sam Field (@sfbuilds)");
    expect(cleanTitle("Sam Field | Harbour Homes", "https://www.harbourhomes.example/team/sam")).toBe("Sam Field");
  });
  it("never keep an email, a phone number or a web address", async () => {
    const { cleanTitle } = await import("../maybe-groups");
    const t = cleanTitle("Contact sam@field.example or 07700 900123 - Field Plumbing, see https://x.example/a and samfield.example/about", "https://fieldplumbing.example/c");
    expect(t).not.toMatch(/@|07700|https?:|\.example/);
  });
  it("fall back to the host when the title is empty or only the host", () => {
    const groups = groupMaybes([{ url: "https://blog.example/a" }, { url: "https://acme.example/", title: "acme.example" }]);
    expect(groups.flatMap((g) => g.titles)).toEqual(["blog.example", "acme.example"]);
  });
  it("cut long titles at a word with an ellipsis", async () => {
    const { pillText } = await import("../maybe-groups");
    const p = pillText("Museum Staff Spotlight: Sam Field, Zoologist, Natural Heritage Programme");
    expect(p.endsWith("…")).toBe(true);
    expect(p.length).toBeLessThanOrEqual(41);
    expect(pillText("Sam Field")).toBe("Sam Field");
  });
  it("are kept with each page by the server", () => {
    expect(page("https://fieldnotes.example/", "Field Notes by Sam Field | Fieldnotes").title).toBe("Field Notes by Sam Field");
    expect(groupMaybes([page("https://x.com/sfbuilds", "Sam Field (@sfbuilds) / X")])[0].titles).toEqual(["Sam Field (@sfbuilds)"]);
  });
});

describe("pills whose title is only the name", () => {
  it("name the site instead, with the page's role or place when it has one", () => {
    const g = groupMaybes([
      page("https://en.wikipedia.org/wiki/Sam_Field", "Sam Field - Wikipedia", "Sam Field (1856 – 1941) was a trade unionist."),
      page("https://uk.linkedin.com/in/samfield-vp", "Sam Field | LinkedIn", "Headline: Vice President of Sales at Moorings\nLocation: Leeds"),
      page("https://uk.linkedin.com/in/sfield-x", "", "Location: Bristol"),
      page("https://linkedin.com/in/s-field-q", "linkedin.com", ""),
      page("https://www.harbourhomes.example/about", "Samuel Field", ""),
    ]);
    const titles = g.flatMap((r) => r.titles);
    expect(titles).toContain("Wikipedia");
    expect(titles).toContain("LinkedIn · Vice President");
    expect(titles).toContain("LinkedIn · Bristol");
    expect(titles).toContain("LinkedIn");
    expect(titles).toContain("harbourhomes.example");
    expect(titles.join(" ")).not.toMatch(/Sam Field|Samuel Field/);
  });
  it("keep a title that says more than the name", async () => {
    const { nameOnly } = await import("../maybe-groups");
    expect(nameOnly("Sam Field", SAM)).toBe(true);
    expect(nameOnly("Samuel Field", SAM)).toBe(true);
    expect(nameOnly("Sam Field · Bass Fishing Hall of Fame", SAM)).toBe(false);
    expect(nameOnly("Sam Field biography and selected quotes", SAM)).toBe(false);
    expect(nameOnly("Making Software", SAM)).toBe(false);
  });
});

describe("snippets for the hover preview", () => {
  it("keep a short snippet with no email, number or address", async () => {
    const { snippetOf } = await import("../maybe-groups");
    const p = page("https://harbourhomes.example/sam", "Sam Field - Harbour Homes", "# Sam Field\nSam builds boats. Email sam@harbourhomes.example or call 07700 900123, more at https://harbourhomes.example/contact and sfbuilds.example. " + "Long words here. ".repeat(30));
    expect(p.snippet).toMatch(/^Sam Field Sam builds boats\./);
    expect(p.snippet).not.toMatch(/@|07700|https?:|\.example/);
    expect(p.snippet!.length).toBeLessThanOrEqual(221);
    expect(p.snippet!.endsWith("…")).toBe(true);
    expect(snippetOf("Call +44 7700 900123 or write to nora@vale.example")).not.toMatch(/\d{4}|@/);
  });
  it("travel with each group's pages", () => {
    const g = groupMaybes([page("https://harbourhomes.example/sam", "Sam Field - Owner - Harbour Homes", "Sam runs Harbour Homes in Leeds.")]);
    expect(g[0].snippets).toEqual(["Sam runs Harbour Homes in Leeds."]);
  });
});

describe("short roles", () => {
  it("keep a one word role's subject and drop a longer role's tail", () => {
    expect(shortRole("Head of Finance")).toBe("Head of Finance");
    expect(shortRole("Vice President of Sales and Marketing at Moorings")).toBe("Vice President");
    expect(shortRole("Director, West Midlands")).toBe("Director");
  });
});
