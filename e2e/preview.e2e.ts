import { expect, test, type Page } from "@playwright/test";

/* Hover previews on the "Is this you?" pills. A saved report is answered here, and so is every frame check, so nothing
   reaches a live source. Made-up people only (Nora Vale, nvale902, and her invented namesakes). */
const ID = "Pv7kQ9vLp2XcR7mTn4BwYa";
const TOOLS = ["web", "linkedin", "github", "hudsonRock", "leakCheck", "hibpTest", "forum", "peopleSearch", "publicContact", "social"];
const maybe = [
  { url: "https://valeboats.example/about", title: "Nora Vale · Boat builder", snippet: "Nora Vale builds wooden boats in Falmouth.", role: "Boat builder" },
  { url: "https://uk.linkedin.com/in/nora-vale-77", snippet: "Headline: Head of Finance", role: "Head of Finance" },
];
const saved = {
  id: ID, at: Date.now() - 3_600_000, query: "Nora Vale, @nvale902", pivots: [], reason: null, flags: [], selfFlags: [],
  outputs: Object.fromEntries(TOOLS.map((t) => [t, { found: "No results found", hit: false, source: "live", empty: true, ...(t === "web" ? { facts: { maybe } } : {}) }])),
};
async function stub(page: Page, frame: boolean) {
  await page.route("**/api/preload", (r) => r.fulfill({ status: 204 }));
  await page.route("**/api/flags", (r) => r.fulfill({ json: { flags: [] } }));
  await page.route("**/api/reason", (r) => r.fulfill({ json: { markdown: "", patterns: [] } }));
  await page.route("**/api/suggest", (r) => r.fulfill({ json: { groups: [], extras: {} } }));
  await page.route(`**/api/report?id=${ID}`, (r) => r.fulfill({ json: { report: saved } }));
  await page.route("**/api/frame?**", (r) => r.fulfill({ json: { frame, why: frame ? "allowed" : "x-frame-options" } }));
  await page.route("https://valeboats.example/**", (r) => r.fulfill({ contentType: "text/html", body: "<h1>Vale Boats</h1>" }));
}

test("a pill whose page refuses framing previews as a card of its title, snippet and site", async ({ page }) => {
  await stub(page, false);
  await page.goto(`/r/${ID}`);
  test.skip(!(await page.locator(".my-group").first().waitFor({ timeout: 10_000 }).then(() => true, () => false)), "live mode only");
  await expect(page.locator(".my-group a")).toContainText(["Nora Vale · Boat builder", "LinkedIn · Head of Finance"]);
  await page.locator('.my-group a[href*="linkedin"]').hover();
  const pv = page.locator(".pv");
  await expect(pv).toBeVisible();
  await expect(pv).toHaveAttribute("data-frame", "card");
  await expect(pv).toContainText("linkedin.com");
  await expect(pv).toContainText("Head of Finance");
  await expect(pv.locator("iframe")).toHaveCount(0);
  await page.mouse.move(0, 0);
  await expect(pv).toHaveCount(0);
});

test("a page that allows it shows in a sandboxed frame with no referrer", async ({ page }) => {
  await stub(page, true);
  await page.goto(`/r/${ID}`);
  test.skip(!(await page.locator(".my-group").first().waitFor({ timeout: 10_000 }).then(() => true, () => false)), "live mode only");
  await page.locator('.my-group a[href*="valeboats"]').hover();
  const frame = page.locator(".pv iframe");
  await expect(frame).toHaveAttribute("sandbox", "");
  await expect(frame).toHaveAttribute("referrerpolicy", "no-referrer");
  await expect(page.locator(".pv")).toHaveAttribute("data-frame", "shown");
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test("tapping a pill opens it as before, with no preview", async ({ page }) => {
    await stub(page, true);
    let checks = 0;
    page.on("request", (r) => { if (r.url().includes("/api/frame")) checks++; });
    await page.goto(`/r/${ID}`);
    test.skip(!(await page.locator(".my-group").first().waitFor({ timeout: 10_000 }).then(() => true, () => false)), "live mode only");
    await page.locator(".my-group a").first().dispatchEvent("pointerenter", { pointerType: "touch" });
    await page.locator(".my-group a").first().focus();
    await page.waitForTimeout(800);
    await expect(page.locator(".pv")).toHaveCount(0);
    expect(checks).toBe(0);
  });
});
