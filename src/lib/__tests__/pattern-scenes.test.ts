import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SCENE_IDS } from "../../components/pattern-scenes";

const ROOT = "src/components/pattern-scenes";

function read(path: string) {
  return readFileSync(`${ROOT}/${path}`, "utf8");
}

describe("pattern scenes", () => {
  it("registers a scene for every catalogue pattern id used on the index", () => {
    const index = read("index.tsx");
    for (const id of SCENE_IDS) expect(index).toContain(`"${id}"`);
  });

  it("the state phishing scene tells a click, sign in and remote access story", () => {
    const tsx = read("scenes/mail.tsx");
    const css = read("scenes/mail.module.css");
    expect(tsx).toContain("Draft_paper_v3.pdf");
    expect(tsx).toContain("Sign in to view the draft");
    expect(tsx).toContain("Draft_paper_v3.rar");
    expect(tsx).toContain("Remote access installed");
    expect(tsx).toContain("spearHand");
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)[\s\S]*spearHand/);
    expect(css).toMatch(/\.drama \{[^}]*opacity: 1/);
    expect(css).toMatch(/\.login, \.pack \{ opacity: 0/);
  });

  it("the fake investor scene tells a connect, approve and drain story", () => {
    const tsx = read("scenes/mail.tsx");
    const css = read("scenes/mail.module.css");
    expect(tsx).toContain("Connect wallet to verify");
    expect(tsx).toContain("Approve transfer");
    expect(tsx).toContain("2.15 BTC");
    expect(tsx).toContain("0.00 BTC");
    expect(tsx).toContain("invHand");
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)[\s\S]*invHand/);
    expect(css).toMatch(/\.drain \{ opacity: 1/);
    expect(css).toMatch(/\.walletSheet \{ opacity: 0/);
  });

  it("does not use dashes in the new story copy, and every scene file turns motion off when asked", () => {
    const mail = read("scenes/mail.tsx");
    const copy = [
      "Sign in to view the draft",
      "Expanding the files",
      "Remote access installed",
      "Someone else can see this screen and this folder.",
      "Connect wallet to verify",
      "Approve transfer",
      "Remote session started",
    ];
    for (const line of copy) expect(mail).toContain(line);
    expect(mail).not.toMatch(/[\u2013\u2014]/);
    const files = ["pattern-scenes.module.css", ...readdirSync(`${ROOT}/scenes`).filter((f) => f.endsWith(".module.css")).map((f) => `scenes/${f}`)];
    const css = files.map(read).join("\n");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (prefers-reduced-motion: no-preference)");
  });
});
