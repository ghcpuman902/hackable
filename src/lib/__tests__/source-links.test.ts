/* Item 10, 11, 14: every source shows a logo, service links reproduce the exact lookup, and other names found for
   the person become one aka line. */
import { describe, expect, it } from "vitest";
import { akaFrom } from "../pivots";
import type { Findings } from "../pattern-score";
import { evidenceFrom, SERVICE_PAGES } from "../report-sources";
import { logoFor, validHost } from "../source-logo";

describe("logoFor", () => {
  it("uses the service's own mark for known sources", () => {
    expect(logoFor("https://github.com/AlexChen")).toEqual({ brand: "github" });
    expect(logoFor("https://en.gravatar.com/octo")).toEqual({ brand: "gravatar" });
    expect(logoFor("https://haveibeenpwned.com/account/a%40b.com")).toEqual({ brand: "hibp" });
    expect(logoFor("https://cavalier.hudsonrock.com/api/json/v2/osint-tools/search-by-username?username=x")).toEqual({ src: "/brand/sources/hudson-rock.png" });
    expect(logoFor("https://api.xposedornot.com/v1/check-email/a%40b.com")).toEqual({ src: "/brand/sources/xposedornot.svg" });
    expect(logoFor("https://leakcheck.io/api/public?check=a%40b.com")).toEqual({ src: "/brand/sources/leakcheck.svg" });
  });
  it("uses a glyph for our own pages and the results sheet", () => {
    expect(logoFor("/patterns#pass-the-cookie")).toEqual({ glyph: "shield-alert" });
    expect(logoFor("source-sheet:web")).toEqual({ glyph: "globe" });
  });
  it("fetches any other site's favicon through our own server", () => {
    expect(logoFor("https://www.example.org/talk")).toEqual({ src: "/api/icon?host=example.org" });
    expect(logoFor("not a url")).toEqual({ glyph: "globe" });
  });
  it("only passes plain hostnames to the icon proxy", () => {
    expect(validHost("example.org")).toBe(true);
    for (const bad of ["localhost", "127.0.0.1", "a/b.com", "evil.com:8080", "", "x"]) expect(validHost(bad)).toBe(false);
  });
});

describe("service links", () => {
  it("link to the exact lookup the check made, not the home page", () => {
    const url = "https://cavalier.hudsonrock.com/api/json/v2/osint-tools/search-by-username?username=alexchen";
    const findings: Findings = {
      hudsonRock: { found: "Found: 4 infected devices", hit: true, source: "live", facts: { lookups: [{ label: "Hudson Rock", url }] } },
      hibpTest: { found: "Found: 3 breaches", hit: true, source: "live", facts: { breaches: [{ name: "Canva" }], checked: ["XposedOrNot"], lookups: [{ label: "XposedOrNot", url: "https://api.xposedornot.com/v1/check-email/a%40b.com" }] } },
    };
    const ev = evidenceFrom(findings);
    expect(ev).toContainEqual({ url, label: "Hudson Rock", topic: "stealer" });
    expect(ev).toContainEqual({ url: "https://api.xposedornot.com/v1/check-email/a%40b.com", label: "XposedOrNot", topic: "breach" });
    expect(ev.some((e) => e.url === SERVICE_PAGES.hudsonrock.url || e.url === SERVICE_PAGES.xposedornot.url)).toBe(false);
  });
  it("fall back to the home page only when no lookup was recorded", () => {
    const ev = evidenceFrom({ hudsonRock: { found: "Found: 1 infected device", hit: true, source: "live" } });
    expect(ev).toContainEqual({ url: SERVICE_PAGES.hudsonrock.url, label: "Hudson Rock", topic: "stealer" });
  });
});

describe("akaFrom", () => {
  it("lists other names, handles and emails once, never one the user typed", () => {
    const aka = akaFrom([
      { from: "GitHub", kind: "name", value: "陈明磊" },
      { from: "GitHub", kind: "handle", value: "alexchen" },
      { from: "Web", kind: "email", value: "alex@example.com", url: "https://example.com" },
    ], ["Alex Chen", "@alexchen"], "陈明磊");
    expect(aka).toEqual(["陈明磊", "alex@example.com"]);
  });
  it("skips the name part of a typed email", () => {
    expect(akaFrom([{ from: "Gravatar", kind: "handle", value: "manglekuo" }, { from: "GitHub", kind: "handle", value: "ghcpuman902" }], ["manglekuo@gmail.com"])).toEqual(["ghcpuman902"]);
  });
  it("skips a handle that is only the typed name written together", () => {
    expect(akaFrom([{ from: "Gravatar", kind: "handle", value: "manglekuo" }, { from: "Web", kind: "email", value: "manglekuo@gmail.com" }], ["Mangle Kuo"])).toEqual(["manglekuo@gmail.com"]);
  });
  it("is empty when nothing new was found", () => {
    expect(akaFrom([], ["Alex Chen"], "alex chen")).toEqual([]);
  });
});
