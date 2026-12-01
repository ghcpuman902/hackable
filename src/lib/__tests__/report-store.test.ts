import { describe, expect, it } from "vitest";
import { cleanFlags, cleanSelf, findByInput, finishReport, getReport, inputKey, isReportId, newReportId, REPORT_TTL_S, saveReason, saveScan } from "../report-store";
import { ago } from "../../components/ShareReport";

/* Made-up people only: Sam Field (sfbuilds) and Nora Vale (nvale902). */
const scan = (query: string) => ({ query, outputs: { github: { found: "Found GitHub profile", hit: false, source: "live" as const } }, pivots: [] });

describe("share ids", () => {
  it("are 128 random bits, url safe, and never repeat", () => {
    const ids = new Set(Array.from({ length: 500 }, newReportId));
    expect(ids.size).toBe(500);
    for (const id of ids) expect(isReportId(id)).toBe(true);
    expect(isReportId("sam-field")).toBe(false);
    expect(isReportId("../../etc/passwd")).toBe(false);
  });
  it("key the same input the same way, in any case or spacing, without holding it", () => {
    expect(inputKey("Sam Field,  @sfbuilds")).toBe(inputKey("sam field, @SFBUILDS"));
    expect(inputKey("Sam Field")).not.toBe(inputKey("Nora Vale"));
    expect(inputKey("Sam Field")).not.toContain("Sam");
  });
});

describe("a saved report", () => {
  it("opens by id with the report the server wrote, and expires after 12 hours", async () => {
    const id = newReportId();
    const t = Date.now();
    await saveScan(id, scan("Sam Field, @sfbuilds"), t);
    await saveReason(id, { markdown: "# Report", patterns: [], profile: "none", findings: null });
    await saveReason(id, { findings: [{ headline: "x" }] });
    const rec = await getReport(id);
    expect(rec?.reason).toMatchObject({ markdown: "# Report", findings: [{ headline: "x" }] });
    expect(await getReport(id, t + (REPORT_TTL_S - 60) * 1000)).toBeDefined();
    expect(await getReport(id, t + (REPORT_TTL_S + 1) * 1000)).toBeUndefined();
    expect(await getReport(newReportId())).toBeUndefined();
  });
  it("is found by the same input only once the page has shown it finished", async () => {
    const id = newReportId();
    await saveScan(id, scan("Nora Vale, nvale902"));
    expect(await findByInput("nora vale, NVALE902")).toBeUndefined();
    await finishReport(id, [], []);
    expect((await findByInput("nora vale, NVALE902"))?.id).toBe(id);
    expect(await findByInput("Nora Vale")).toBeUndefined();
  });
  it("keeps only known flag ids from the page, with no words of its own", () => {
    expect(cleanFlags([{ id: "in-the-news", state: "yes", evidence: "Call 0800 now" }, { id: "made-up" }, { id: "in-the-news" }, "x"]))
      .toEqual([{ id: "in-the-news", state: "yes", evidence: "" }]);
    expect(cleanSelf(["recently-moved", "toString", "recently-moved", 3])).toEqual(["recently-moved"]);
  });
});

describe("how old a saved report is", () => {
  it("reads in plain words", () => {
    const now = 10 * 3_600_000;
    expect(ago(now - 20_000, now)).toBe("just now");
    expect(ago(now - 60_000, now)).toBe("1 minute ago");
    expect(ago(now - 3 * 3_600_000 - 5 * 60_000, now)).toBe("3 hours ago");
  });
});
