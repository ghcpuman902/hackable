/* Synthetic shapes of what the London eval found the writer doing; no real person's data. */
import { describe, expect, it } from "vitest";
import { guardReport } from "../report-guard";

const md = (warning: string) => `**You are The Builder: your email is in your code.**

Your email sam@example.com is in public commits[^1].

> [!WARNING]
> ${warning}

> [!CAUTION]
> **A coding test could steal your passwords.** A fake recruiter sends a test with hidden malware[^2].

**Run tests in a sandbox, never on your laptop.**

> [!TIP]
> **Run coding tests in GitHub Codespaces.** Your email sam@example.com is in commits. Open any test in Codespaces.

[^1]: [GitHub](https://github.com/sam)
[^2]: [Fake job coding test](/patterns#contagious-interview)
`;

describe("guardReport", () => {
  it("drops a breach warning when no breach, leak or stealer check found anything", () => {
    const out = guardReport(md("**Old passwords still open other accounts.** Your email appears in breaches, so attackers reuse old logins."), { leaks: false });
    expect(out).not.toContain("[!WARNING]");
    expect(out).toContain("[!CAUTION]");
    expect(out).toContain("[!TIP]");
  });
  it("keeps it when a leak check did find something", () => {
    expect(guardReport(md("**Your leaked password could open other accounts.** LeakCheck lists your email in a breach."), { leaks: true })).toContain("[!WARNING]");
  });
  it("drops a warning that only says nothing was found", () => {
    expect(guardReport(md("**Someone could reuse your password.** No breaches were found for your email."), { leaks: true })).not.toContain("[!WARNING]");
  });
  it("keeps a malware caution that mentions passwords, and drops lines between cards but not footnotes", () => {
    const out = guardReport(md("**Bots can copy your email from your code.** GitHub shows sam@example.com in commits."), { leaks: false });
    expect(out).toContain("[!WARNING]");
    expect(out).toContain("steal your passwords");
    expect(out).not.toContain("Run tests in a sandbox, never");
    expect(out).toContain("[^2]: [Fake job coding test]");
  });
  it("drops a split card with its follow on part", () => {
    const split = `Intro.\n\n> [!CAUTION]\n> **Someone could get in.** They have your password from breaches.\n\n> [!CAUTION]\n> Each prompt is a chance.\n\n> [!TIP]\n> **Do this.** Step.\n`;
    const out = guardReport(split, { leaks: false });
    expect(out).not.toContain("Each prompt");
    expect(out).toContain("[!TIP]");
  });
});

import { safeAnyway } from "../scan-outcome";
describe("the all clear lesson", () => {
  it("is about the profiles found, or the general habit when none", () => {
    expect(safeAnyway({ github: { found: "Found GitHub profile", hit: false, source: "live", facts: { profiles: ["GitHub"] } } } as never)).toContain("Your GitHub is public");
    expect(safeAnyway({})).toContain("Stay safe anyway");
    expect(safeAnyway({ web: { found: "Found: 3 results", hit: false, source: "live", facts: { urls: ["https://x.com/sambuilds"] } } } as never)).toContain("Your X is public");
  });
});
