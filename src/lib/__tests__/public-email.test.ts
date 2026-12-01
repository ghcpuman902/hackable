import { describe, expect, it } from "vitest";
import { belongsTo, deobfuscate, extractEmails, pickPublicEmails, validEmail } from "../public-email";
import { signalsFrom } from "../pattern-score";

const jane = { names: ["Jane Doe Smith"], handles: ["janedoe-demo"] };

describe("extractEmails", () => {
  it("finds plain, mailto and obfuscated addresses, lower cased and once", () => {
    const text = 'Write to <a href="mailto:Jane.Smith@Acme.co.uk">me</a>, or jane.smith@acme.co.uk. Also kai [at] mercer [dot] dev and rose(at)hart(dot)io';
    expect(extractEmails(text)).toEqual(["jane.smith@acme.co.uk", "kai@mercer.dev", "rose@hart.io"]);
  });
  it("undoes HTML entity and URL encoded at signs", () => {
    expect(deobfuscate("jane&#64;acme.com jane%40acme.com")).toBe("jane@acme.com jane@acme.com");
  });
  it("drops a trailing full stop", () => {
    expect(extractEmails("Email jane@acme.com.")).toEqual(["jane@acme.com"]);
  });
});

describe("validEmail", () => {
  it.each(["jane@acme.com", "jane.smith+news@sub.acme.co.uk", "j_smith@acme.io"])("keeps %s", (e) => expect(validEmail(e)).toBe(true));
  it.each([
    "logo@2x.png", "icon@3x.webp", "john.doe@acme.com", "jane@example.com", "you@domain.com", "noreply@acme.com", "no-reply@acme.com",
    "support@acme.com", "123@users.noreply.github.com", "abc@sentry.io", ".jane@acme.com", "jane..doe@acme.com",
    "jane@acme", "jane@-acme.com", "jane@acme.c0m", "a@b@c.com", `${"a".repeat(65)}@acme.com`,
  ])("rejects %s", (e) => expect(validEmail(e)).toBe(false));
});

describe("belongsTo", () => {
  it("matches the full name, initial plus surname, a handle or their own domain", () => {
    expect(belongsTo("janedoesmith@gmail.com", jane)).toBe(true);
    expect(belongsTo("jsmith@acme.com", jane)).toBe(true);
    expect(belongsTo("janedoe-demo@proton.me", jane)).toBe(true);
    expect(belongsTo("hello@janesmith.dev", { names: ["Jane Smith"] })).toBe(true);
    expect(belongsTo("hi@studio.io", { names: ["Jane Smith"], domains: ["studio.io"] })).toBe(true);
  });
  it("rejects someone else with a shared surname or an unrelated inbox", () => {
    expect(belongsTo("mingjerkuo@gmail.com", { names: ["Mangle Kuo"] })).toBe(false);
    expect(belongsTo("contact@rocketreach.co", jane)).toBe(false);
    expect(belongsTo("smith@acme.com", jane)).toBe(false);
  });
});

describe("pickPublicEmails", () => {
  const pages = [
    { url: "https://github.com/janedoe-demo/repo/commit/abc", text: "janedoe-demo@proton.me", weight: 1 },
    { url: "https://github.com/janedoe-demo/repo/commit/def", text: "janedoe-demo@proton.me", weight: 1 },
    { url: "https://janedoesmith.dev/", text: '<a href="mailto:jane@janedoesmith.dev">Email</a> logo@2x.png', weight: 3 },
    { url: "http://insecure.example/", text: "janedoesmith@gmail.com" },
    { url: "https://people.example/", text: "Contact someone.else@acme.com" },
  ];
  it("keeps only valid addresses that belong to the person, each with an https source", () => {
    const out = pickPublicEmails(pages, { ...jane, domains: ["janedoesmith.dev"] });
    expect(out).toEqual([
      { email: "jane@janedoesmith.dev", url: "https://janedoesmith.dev/", own: true },
      { email: "janedoe-demo@proton.me", url: "https://github.com/janedoe-demo/repo/commit/abc", own: true },
    ]);
  });
  it("ranks their own site above many commits", () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ url: `https://github.com/x/y/commit/${i}`, text: "janedoe-demo@proton.me", weight: 1 }));
    const out = pickPublicEmails([...many, pages[2]], { ...jane, domains: ["janedoesmith.dev"] });
    expect(out[0].email).toBe("jane@janedoesmith.dev");
  });
  it("finds nothing on pages with no address of theirs", () => {
    expect(pickPublicEmails([pages[4]], jane)).toEqual([]);
  });
});

describe("a listed public email in the report", () => {
  it("counts as an exposed email", () => {
    const web = { found: "Found: public email", hit: true, source: "live" as const, facts: { publicEmails: [{ email: "jane@janedoesmith.dev", url: "https://janedoesmith.dev/" }] } };
    expect(signalsFrom({ web })).toContain("email-exposed");
    expect(signalsFrom({ web: { found: "Found: 2 results", hit: false, source: "live" } })).not.toContain("email-exposed");
  });
});
