import { describe, expect, it } from "vitest";
import { severityOf } from "../severity";

describe("report severity for the glow", () => {
  it("stays idle until the report is done", () => expect(severityOf({ done: false, failed: false, hits: 4 })).toBe("idle"));
  it("is failed when the scan failed", () => expect(severityOf({ done: true, failed: true, hits: 0 })).toBe("failed"));
  it("is none when nothing was found", () => expect(severityOf({ done: true, failed: false, hits: 0, markdown: "> [!CAUTION]\n> x" })).toBe("none"));
  it("is high when the report warns of a scam", () => expect(severityOf({ done: true, failed: false, hits: 1, markdown: "> [!WARNING]\n> a\n\n> [!CAUTION]\n> b" })).toBe("high"));
  it("is medium when the report only flags a leak", () => expect(severityOf({ done: true, failed: false, hits: 2, markdown: "> [!WARNING]\n> a" })).toBe("medium"));
  it("holds idle while the written report is still on its way", () => expect(severityOf({ done: true, failed: false, hits: 2, markdown: null })).toBe("idle"));
  it("falls back to the hit count without a written report", () => {
    expect(severityOf({ done: true, failed: false, hits: 1 })).toBe("medium");
    expect(severityOf({ done: true, failed: false, hits: 3 })).toBe("high");
  });
});
