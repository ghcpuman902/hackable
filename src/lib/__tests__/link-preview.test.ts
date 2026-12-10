/* Link previews: every real case and every printed source has stored data (or a deliberate fallback), the stored files
   exist and are small, and a link with nothing stored still has a site name, a title and a domain to show. */
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import fraud from "../fraud-patterns.json";
import cards from "../../data/link-cards.json";
import icons from "../../data/link-icons.json";
import { PATTERN_CATALOGUE } from "../../data/pattern-catalogue";
import { PATTERN_RESOURCES } from "../../data/pattern-resources";
import { CARD_IMAGE, domainOf, iconFor, linkCard } from "../link-preview";
import { logoFor } from "../source-logo";

const ROOT = path.resolve(__dirname, "../../..");
const pub = (p: string) => path.join(ROOT, "public", p);
const caseUrls = [...new Set(PATTERN_CATALOGUE.flatMap((p) => p.cases.map((c) => c.url)))];
const sampleUrls = ["preset-reports.ts", "preset-findings.ts"].flatMap((f) => readFileSync(path.join(ROOT, "src/lib", f), "utf8").match(/https?:\/\/[^\s"'`)>\]\\]+/g) ?? []).map((u) => u.replace(/[.,;]+$/, ""));
const printed = [...new Set([...caseUrls, ...Object.values(PATTERN_RESOURCES).flat().map((r) => r.url), ...fraud.patterns.flatMap((p) => p.sources), ...sampleUrls])];
const stored = cards as Record<string, { status: string; title?: string; site?: string; image?: string; width?: number; height?: number }>;

describe("stored link data", () => {
  it("has an entry for every real case, so a new case is not shown without one", () => {
    const missing = caseUrls.filter((u) => !stored[u]);
    expect(missing, `run scripts/fetch-link-previews.mjs for: ${missing.join(", ")}`).toEqual([]);
  });

  it("has no entry for a case that is no longer shown", () => {
    expect(Object.keys(stored).filter((u) => !caseUrls.includes(u))).toEqual([]);
  });

  it("keeps every card image on disk, cropped to the card's shape and under 100 KB", () => {
    for (const [url, c] of Object.entries(stored)) {
      if (!c.image) continue;
      expect(c.image, url).toMatch(/^\/link-previews\/[a-f\d]{10}\.webp$/);
      expect(existsSync(pub(c.image)), `${c.image} is missing`).toBe(true);
      expect(statSync(pub(c.image)).size, c.image).toBeLessThan(100 * 1024);
      expect([c.width, c.height], url).toEqual([CARD_IMAGE.width, CARD_IMAGE.height]);
    }
  });

  it("keeps every stored icon on disk, a small 64 pixel png, for a host that is really printed", () => {
    const hosts = new Set(printed.map(domainOf));
    for (const h of icons) {
      expect(hosts.has(h), `${h} has an icon but no link uses it`).toBe(true);
      const f = pub(`/link-previews/icons/${h}.png`);
      expect(existsSync(f), `${h}.png is missing`).toBe(true);
      expect(statSync(f).size, h).toBeLessThan(40 * 1024);
      const png = readFileSync(f);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], h).toEqual([64, 64]);
    }
  });

  it("stores no remote address: images and icons are our own files", () => {
    expect(JSON.stringify(cards)).not.toMatch(/https?:\/\/[^"]*\.(webp|png|jpe?g|gif|ico)/i);
  });
});

describe("linkCard", () => {
  const url = caseUrls.find((u) => stored[u]?.image)!;

  it("shows the stored image with its shape, and keeps our own title and outlet", () => {
    const c = linkCard(url, { title: "Our title", outlet: "Our outlet" });
    expect(c.image).toEqual({ src: stored[url].image, width: 640, height: 335 });
    expect(c.title).toBe("Our title");
    expect(c.site).toBe("Our outlet");
    expect(c.domain).toBe(domainOf(url));
  });

  it("falls back to the site name and domain for a link with nothing stored", () => {
    const c = linkCard("https://www.example.org/some/page");
    expect(c).toEqual({ url: "https://www.example.org/some/page", domain: "example.org", site: "example.org", title: "example.org", icon: null, image: null });
  });

  it("uses the page's own site name and title only when we hold none", () => {
    const withOg = Object.entries(stored).find(([, c]) => c.site && c.title);
    if (!withOg) return;
    const c = linkCard(withOg[0]);
    expect(c.site).toBe(withOg[1].site);
    expect(c.title).toBe(withOg[1].title);
  });

  it("has no image for a case whose page could not be fetched, but still a card to show", () => {
    const failed = caseUrls.filter((u) => !stored[u]?.image);
    expect(failed.length).toBeGreaterThan(0);
    for (const u of failed) {
      const c = linkCard(u, { title: "T", outlet: "O" });
      expect(c.image, u).toBeNull();
      expect(c.title).toBe("T");
      expect(c.domain, u).not.toBe("");
    }
  });
});

describe("site icons", () => {
  it("returns the stored file for a host, with or without www, or null", () => {
    const host = icons[0];
    expect(iconFor(host)).toBe(`/link-previews/icons/${host}.png`);
    expect(iconFor(`https://www.${host}/page`)).toBe(`/link-previews/icons/${host}.png`);
    expect(iconFor("https://no-such-site.example/")).toBeNull();
    expect(iconFor("not a url")).toBeNull();
  });

  it("is what the report's source logos use for a stored site, and the proxy only for any other", () => {
    const host = icons.find((h) => !/(^|\.)(github|linkedin|gravatar|instagram|x|twitter|keybase|hudsonrock|leakcheck|xposedornot|haveibeenpwned)\./.test(`${h}.`) )!;
    expect(logoFor(`https://${host}/a`)).toEqual({ src: `/link-previews/icons/${host}.png` });
    expect(logoFor("https://www.example.org/talk")).toEqual({ src: "/api/icon?host=example.org" });
  });

  it("covers the hosts of the fraud pattern sources, except where a site gave no icon", () => {
    const sources = [...new Set(fraud.patterns.flatMap((p) => p.sources).map(domainOf))];
    const without = sources.filter((h) => !icons.includes(h));
    expect(without.length, `no icon: ${without.join(", ")}`).toBeLessThanOrEqual(Math.ceil(sources.length * 0.25));
  });
});
