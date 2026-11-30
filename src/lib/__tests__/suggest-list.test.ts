import { describe, expect, it } from "vitest";
import { pageGroups, SUG_PAGE, SUG_PAGES, type SugGroup } from "../suggest";
import { nextStep, toAdd, withActions, type Opt } from "../suggest-list";

const add = (v: string): Opt => ({ kind: "add", cat: "web", title: v, detail: v, value: v });
const rows = (cat: SugGroup["cat"], n: number) => ({ cat, rows: Array.from({ length: n }, (_, i) => ({ cat, title: `${cat}${i}`, detail: "", value: `${cat}.com/${i}` })) });

describe("dropdown actions", () => {
  it("puts Show more where Add all was and Add all last, where Done was", () => {
    const out = withActions([add("a"), add("b"), add("c"), add("d")], { hidden: 3, canFetch: false, loading: false });
    expect(out.map((o) => o.kind)).toEqual(["add", "add", "add", "add", "more", "all"]);
    expect(out.some((o) => (o.kind as string) === "done")).toBe(false);
  });
  it("offers Show more when the next page could find more, and marks it loading", () => {
    expect(withActions([add("a")], { hidden: 0, canFetch: true, loading: false }).map((o) => o.kind)).toEqual(["add", "more", "all"]);
    expect(withActions([add("a")], { hidden: 0, canFetch: true, loading: true }).find((o) => o.kind === "more")).toEqual({ kind: "more", loading: true });
  });
  it("drops Show more when everything is showing, and Add all when nothing can be added", () => {
    expect(withActions([add("a")], { hidden: 0, canFetch: false, loading: false }).map((o) => o.kind)).toEqual(["add", "all"]);
    const prefix: Opt = { kind: "prefix", cat: "github", brand: "github", value: "github.com/", insert: true };
    expect(withActions([prefix], { hidden: 0, canFetch: false, loading: false }).map((o) => o.kind)).toEqual(["prefix"]);
  });
  it("Add all adds every visible profile and public email once, in order", () => {
    const email: Opt = { kind: "email", value: "jane@janedoesmith.dev", source: "https://janedoesmith.dev/", host: "janedoesmith.dev" };
    expect(toAdd([email, add("a"), add("a"), add("b"), { kind: "more", loading: false }, { kind: "all" }])).toEqual(["jane@janedoesmith.dev", "a", "b"]);
  });
  it("Show more reveals fetched rows first, then asks for the next page, and stops at the last page", () => {
    expect(nextStep(4, 10, 1, true, SUG_PAGE, SUG_PAGES)).toEqual({ reveal: 8 });
    expect(nextStep(8, 10, 1, true, SUG_PAGE, SUG_PAGES)).toEqual({ reveal: 10 });
    expect(nextStep(10, 10, 1, true, SUG_PAGE, SUG_PAGES)).toEqual({ fetch: 2 });
    expect(nextStep(10, 10, 1, false, SUG_PAGE, SUG_PAGES)).toBeNull();
    expect(nextStep(10, 10, SUG_PAGES, true, SUG_PAGE, SUG_PAGES)).toBeNull();
  });
});

describe("pageGroups", () => {
  it("shares the first rows out across sources in turn, in group order", () => {
    const out = pageGroups([rows("linkedin", 5), rows("github", 1), rows("web", 5)], 4);
    expect(out.map((g) => g.rows.length)).toEqual([2, 1, 1]);
    expect(pageGroups([rows("linkedin", 5), rows("github", 1), rows("web", 5)], 8).map((g) => g.rows.length)).toEqual([4, 1, 3]);
  });
  it("shows everything when fewer rows than asked", () => {
    expect(pageGroups([rows("web", 2)], 4)[0].rows.length).toBe(2);
  });
});
