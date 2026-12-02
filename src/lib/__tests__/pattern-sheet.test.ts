import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import fraud from "../fraud-patterns.json";
import { PATTERN_RESOURCES } from "../../data/pattern-resources";
import { isDeadUrl, PATTERN_CATALOGUE } from "../../data/pattern-catalogue";
import { PATTERN_IDS, patternHref, patternIdFromLocation, shortDate } from "../pattern-link";

const ids = fraud.patterns.map((p) => p.id);
const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

describe("further reading on the pattern sheet", () => {
  it("covers every pattern, and only the patterns that exist", () => {
    expect(Object.keys(PATTERN_RESOURCES).sort()).toEqual([...ids].sort());
  });

  it("gives every pattern two to four resources", () => {
    for (const id of ids) {
      const n = PATTERN_RESOURCES[id as keyof typeof PATTERN_RESOURCES].length;
      expect(n, id).toBeGreaterThanOrEqual(2);
      expect(n, id).toBeLessThanOrEqual(4);
    }
  });

  it("uses https addresses, never repeated within a pattern and none of the known dead ones", () => {
    for (const [id, list] of Object.entries(PATTERN_RESOURCES)) {
      const urls = list.map((r) => r.url);
      expect(new Set(urls).size, `${id} repeats an address`).toBe(urls.length);
      for (const r of list) {
        expect(r.url, `${id}: ${r.title}`).toMatch(/^https:\/\//);
        expect(() => new URL(r.url), r.url).not.toThrow();
        expect(isDeadUrl(r.url), `${id}: ${r.url} is on the dead list`).toBe(false);
      }
    }
  });

  it("has a title and an outlet for each, without dashes", () => {
    for (const [id, list] of Object.entries(PATTERN_RESOURCES)) {
      for (const r of list) {
        expect(r.title.trim(), id).not.toBe("");
        expect(r.outlet.trim(), id).not.toBe("");
        expect(`${r.title} ${r.outlet}`, `${id}: ${r.title}`).not.toMatch(/[\u2013\u2014]|\s-\s|\w-\w/);
      }
    }
  });

  it("is its own list: it is not the card's sources list repeated", () => {
    for (const p of fraud.patterns) {
      const own = PATTERN_RESOURCES[p.id as keyof typeof PATTERN_RESOURCES].filter((r) => !p.sources.includes(r.url));
      expect(own.length, `${p.id} should add reading beyond its sources`).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("the pattern sheet's address", () => {
  it("knows exactly the ids in fraud-patterns.json", () => {
    expect(Object.keys(PATTERN_IDS).sort()).toEqual([...ids].sort());
  });

  it("is /patterns?pattern=<id>", () => {
    expect(patternHref("sim-swap")).toBe("/patterns?pattern=sim-swap");
  });

  it("reads a pattern from ?pattern= and from the older #id, and nothing else", () => {
    expect(patternIdFromLocation({ search: "?pattern=sim-swap", hash: "" })).toBe("sim-swap");
    expect(patternIdFromLocation({ search: "", hash: "#pig-butchering" })).toBe("pig-butchering");
    expect(patternIdFromLocation({ search: "?pattern=sim-swap", hash: "#romance-scam" })).toBe("sim-swap");
    expect(patternIdFromLocation({ search: "", hash: "#g-other" })).toBeNull();
    expect(patternIdFromLocation({ search: "?pattern=nope", hash: "" })).toBeNull();
    expect(patternIdFromLocation({ search: "?pattern=__proto__", hash: "" })).toBeNull();
    expect(patternIdFromLocation({ search: "", hash: "" })).toBeNull();
  });
});

describe("the sheet's content", () => {
  it("writes a case date as 22 Sep 2026", () => {
    expect(shortDate("2026-09-22")).toBe("22 Sep 2026");
    expect(shortDate("2024-05-07")).toBe("7 May 2024");
  });

  it("has dated cases and steps in the catalogue for the sheet to show", () => {
    for (const p of PATTERN_CATALOGUE) {
      expect(p.cases.length, p.id).toBeGreaterThan(0);
      for (const c of p.cases) expect(c.date, `${p.id} ${c.url}`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.unfolds.length, p.id).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("where a pattern is clicked", () => {
  it("opens the sheet from the report row, the report sections, the references and the catalogue", () => {
    expect(read("components/PatternCards.tsx")).toMatch(/<PatternOpenLink className="pr-card" id=\{p\.id\}>/);
    expect(read("components/Report.tsx")).toMatch(/<PatternOpenLink id=\{id\} className="cite-open">/);
    expect(read("components/ReportMarkdown.tsx")).toMatch(/PatternOpenLink id=\{pattern as PatternId\}/);
    expect(read("app/patterns/page.tsx")).toMatch(/<PatternOpenLink id=\{p\.id\} className="pt-open">/);
  });

  it("no longer sends a card to the catalogue's hash address", () => {
    expect(read("components/PatternCards.tsx")).not.toMatch(/patterns#/);
    expect(read("app/patterns/page.tsx")).not.toMatch(/href=\{?[`"]\/patterns#/);
  });

  it("mounts one provider for the whole site", () => {
    expect(read("app/layout.tsx")).toMatch(/<PatternSheetProvider>\{children\}<SiteFooter \/><\/PatternSheetProvider>/);
  });

  it("closes with Back without letting the search flow's popstate handler restart a report", () => {
    const sheet = read("components/PatternSheet.tsx");
    expect(sheet).toMatch(/addEventListener\("popstate", onPop, true\)/);
    expect(sheet).toMatch(/stopImmediatePropagation/);
  });

  it("moves only when reduced motion is not asked for", () => {
    /* Take out every @media block whose condition is no-preference, and the keyframes; no motion may be left. */
    let css = read("components/pattern-sheet.css").replace(/@keyframes[^{]*\{(?:[^{}]|\{[^{}]*\})*\}/g, "");
    for (let i = css.indexOf("@media"); i !== -1; i = css.indexOf("@media")) {
      const open = css.indexOf("{", i);
      let depth = 1, j = open + 1;
      for (; depth && j < css.length; j++) depth += css[j] === "{" ? 1 : css[j] === "}" ? -1 : 0;
      const head = css.slice(i, open);
      css = css.slice(0, i) + (/no-preference/.test(head) ? "" : css.slice(open + 1, j - 1)) + css.slice(j);
    }
    const motion = [...css.matchAll(/(?:animation|transition)\s*:\s*([^;}]*)/g)].map((m) => m[1].trim());
    expect(motion.filter((v) => v !== "none")).toEqual([]);
  });
});
