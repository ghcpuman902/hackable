import { expect, test, type Page } from "@playwright/test";

/* Share links and saved reports. Every live call is answered here, so nothing reaches a live source.
   Made-up people only (Sam Field, sfbuilds). */
async function stubLiveCalls(page: Page) {
  await page.route("**/api/preload", (r) => r.fulfill({ status: 204 }));
  await page.route("**/api/flags", (r) => r.fulfill({ json: { flags: [] } }));
  await page.route("**/api/reason", (r) => r.fulfill({ json: { markdown: "", patterns: [] } }));
  await page.route("**/api/suggest", (r) => r.fulfill({ json: { groups: [], extras: {} } }));
}
const ID = "Zs3kQ9vLp2XcR7mTn4BwYa";
const TOOLS = ["web", "linkedin", "github", "hudsonRock", "leakCheck", "hibpTest", "forum", "peopleSearch", "publicContact", "social"];
const saved = {
  id: ID, at: Date.now() - 2 * 3_600_000, query: "Sam Field, @sfbuilds", pivots: [], reason: null, flags: [], selfFlags: [],
  outputs: Object.fromEntries(TOOLS.map((t) => [t, { found: t === "github" ? "Found GitHub profile" : "No results found", hit: false, source: "live", empty: t !== "github",
    ...(t === "github" ? { facts: { profiles: ["GitHub"], urls: ["https://github.com/sfbuilds"] } } : {}) }])),
};

test("a share link opens its saved report straight away, with no new scan", async ({ page }) => {
  await stubLiveCalls(page);
  await page.route(`**/api/report?id=${ID}`, (r) => r.fulfill({ json: { report: saved } }));
  let scans = 0;
  page.on("request", (req) => { if (req.url().endsWith("/api/scan")) scans++; });
  const res = await page.goto(`/r/${ID}`);
  expect(res?.headers()["x-robots-tag"]).toContain("noindex");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator("#report")).toBeVisible({ timeout: 10_000 });
  test.skip(!(await page.locator(".er-card, .sum").first().isVisible()), "live mode only");
  await expect(page.locator(".run-again")).toContainText("Saved report from 2 hours ago.");
  await expect(page.locator(".share-btn")).toHaveAttribute("data-url", new RegExp(`/r/${ID}$`));
  expect(new URL(page.url()).search).toBe("");
  expect(scans).toBe(0);

  /* Run again scans afresh and moves to the home address. */
  await page.route("**/api/scan", (r) => r.abort());
  const again = page.waitForRequest((req) => req.url().endsWith("/api/scan"));
  await page.locator(".run-again button").click();
  expect((await again).postData()).toContain("sfbuilds");
  await expect.poll(() => new URL(page.url()).pathname).toBe("/");
});

test("an expired share link says so, and is never indexed", async ({ page }) => {
  await stubLiveCalls(page);
  await page.goto("/r/AAAAAAAAAAAAAAAAAAAAAA");
  await expect(page.locator(".er-card")).toContainText("This report has expired.");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("a famous person's report shares its public address and offers Run again", async ({ page }) => {
  await stubLiveCalls(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Jensen Huang" }).click();
  await expect(page.locator("#report")).toBeVisible({ timeout: 10_000 });
  await expect(page.locator(".share-btn")).toHaveAttribute("data-url", /\/\?q=.*Jensen/);
  /* "Share report" on every device: the report is full of links, so "Copy link" read as one of them. */
  await expect(page.locator(".share-btn")).toHaveText("Share report");
  await expect(page.locator(".run-again button")).toHaveText("Run again");
});
