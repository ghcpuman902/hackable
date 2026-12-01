/* Namesakes: synthetic shapes of the wrong person matches the London eval found (people search pages, a namesake's
   site, several LinkedIn profiles for one name). No real person's data. */
import { describe, expect, it } from "vitest";
import { ownLinkedin } from "../live-sources";
import { pickPublicEmails, tieOf } from "../public-email";

const sam = { names: ["Sam Field"], handles: ["sfbuilds"] };

describe("public email identity", () => {
  it("never takes an address from a people search page", () => {
    expect(pickPublicEmails([{ url: "https://contactout.com/Sam-Field-123", text: "samfieldacca@gmail.com" }], { names: ["Sam Field"] })).toEqual([]);
  });
  it("needs a search result to name a handle before a name only address counts", () => {
    const page = { url: "https://somefirm.com/people/sam-field", text: "Sam Field, partner. sam.field@somefirm.com" };
    expect(pickPublicEmails([page], sam)).toEqual([]);
    expect(pickPublicEmails([{ ...page, text: page.text + " Follow @sfbuilds" }], sam)).toEqual([{ email: "sam.field@somefirm.com", url: page.url, own: false }]);
  });
  it("keeps the old behaviour for a bare name search", () => {
    expect(pickPublicEmails([{ url: "https://samfield.dev/", text: "hi@samfield.dev", weight: 3 }], { names: ["Sam Field"] })).toHaveLength(1);
  });
  it("ties a handle exactly, never a longer name that contains it", () => {
    expect(tieOf("sfbuilds@gmail.com", sam)).toBe("handle");
    expect(tieOf("sfbuilds92@gmail.com", sam)).toBe("handle");
    expect(tieOf("sfbuildsltd@gmail.com", sam)).toBeNull();
    /* A handle that is only the name run together is a name tie. */
    expect(tieOf("samfield@gmail.com", { names: ["Sam Field"], handles: ["SamField"] })).toBe("name");
  });
});

describe("LinkedIn identity", () => {
  it("keeps the profile whose address holds a handle", () => {
    expect(ownLinkedin(["https://linkedin.com/in/samfield", "https://linkedin.com/in/sam-field-1a2b3c"], ["samfield"])).toEqual(["https://linkedin.com/in/samfield"]);
  });
  it("claims none when several different profiles share the name", () => {
    expect(ownLinkedin(["https://linkedin.com/in/sam-field-1a2b3c", "https://linkedin.com/in/sam-field-9z8y7x"], ["sfx"])).toEqual([]);
  });
  it("keeps one profile seen on two hosts", () => {
    expect(ownLinkedin(["https://uk.linkedin.com/in/samf", "https://linkedin.com/in/samf"], [])).toHaveLength(2);
  });
});
