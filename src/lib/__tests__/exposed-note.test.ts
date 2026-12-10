import { describe, expect, it } from "vitest";
import { PATTERN_CATALOGUE } from "../../data/pattern-catalogue";
import fraud from "../fraud-patterns.json";
import { exposedNote } from "../exposed-note";
import type { FlagHit, FlagId } from "../flags";
import { fromSignals, pickPatterns, signalsFrom, withTraitSignals } from "../pattern-score";

const yes = (...ids: FlagId[]): FlagHit[] => ids.map((id) => ({ id, state: "yes", evidence: "" }));
const picks = (flags: FlagHit[]) => {
  const signals = signalsFrom({}, flags);
  const cls = fromSignals(signals);
  return pickPatterns({ signals: withTraitSignals(signals, []), profile: cls.profile, traits: cls.traits }).map((p) => p.id);
};

describe("the note for a phone number or home address in a breach", () => {
  it("shows only for those two findings", () => {
    expect(exposedNote([])).toBeNull();
    expect(exposedNote(["passwords-in-breaches", "stealer-log-hit", "public-email-in-commits"])).toBeNull();
    expect(exposedNote(["phone-number-exposed"])).not.toBeNull();
    expect(exposedNote(["home-address-exposed"])).not.toBeNull();
  });

  it("names what the breach held, and says a caller who knows it proves nothing", () => {
    expect(exposedNote(["phone-number-exposed"])).toContain("**A caller who knows your number proves nothing.** A breach held your phone number.");
    expect(exposedNote(["home-address-exposed"])).toContain("**A caller who knows your address proves nothing.** A breach held your home address.");
    expect(exposedNote(["home-address-exposed", "phone-number-exposed"])).toContain("**A caller who knows these details proves nothing.** A breach held your phone number and home address. Assume every company that holds them will leak them one day");
  });

  it("is one NOTE card with the call back step and what to guard instead", () => {
    const note = exposedNote(["phone-number-exposed", "home-address-exposed"])!;
    expect(note.startsWith("> [!NOTE]\n> **")).toBe(true);
    expect(note.split("\n")).toHaveLength(2);
    expect(note).toContain("Hang up and call back on the number in the app or on your card.");
    expect(note).toMatch(/passkey or Face ID with two step verification on your email/);
    expect(note).toMatch(/SIM PIN and port out protection from your mobile provider/);
    expect(note).toMatch(/a different password for every site\.$/);
  });

  it("follows the house style: no dashes, a hook of at most eight words", () => {
    for (const flags of [["phone-number-exposed"], ["home-address-exposed"], ["phone-number-exposed", "home-address-exposed"]] as FlagId[][]) {
      const note = exposedNote(flags)!;
      expect(note).not.toMatch(/[\u2012-\u2015-]/);
      const hook = note.match(/\*\*(.+?)\*\*/)![1];
      expect(hook.split(/\s+/).length).toBeLessThanOrEqual(8);
    }
  });

  /* A meta point, not a trick: no pattern of its own, and the picks for these findings stay as they were before the note. */
  it("adds no pattern and leaves the ranking as it was", () => {
    expect(PATTERN_CATALOGUE.map((p) => p.id).sort()).toEqual(fraud.patterns.map((p) => p.id).sort());
    expect(PATTERN_CATALOGUE.some((p) => /exposed|already-out|leaked-details/.test(p.id))).toBe(false);
    expect(picks(yes("phone-number-exposed"))).toEqual(["task-scam", "pig-butchering", "sim-swap"]);
    expect(picks(yes("home-address-exposed"))).toEqual(["after-move-council-letter", "doxxing-swatting"]);
    expect(picks(yes("phone-number-exposed", "home-address-exposed"))).toEqual(["doxxing-swatting", "task-scam", "fake-bank-call"]);
    expect(picks(yes("phone-number-exposed", "home-address-exposed", "passwords-in-breaches"))).toEqual(["sim-swap", "doxxing-swatting", "task-scam"]);
  });
});
