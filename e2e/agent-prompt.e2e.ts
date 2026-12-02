import { expect, test, type Page } from "@playwright/test";

/* Copy prompt, next to Share report, and the hosted guide it points at. Sample people only; every live call is stubbed. */
async function stubLiveCalls(page: Page) {
  await page.route("**/api/preload", (r) => r.fulfill({ status: 204 }));
  await page.route("**/api/flags", (r) => r.fulfill({ json: { flags: [] } }));
  await page.route("**/api/reason", (r) => r.fulfill({ json: { markdown: "", patterns: [] } }));
  await page.route("**/api/suggest", (r) => r.fulfill({ json: { groups: [], extras: {} } }));
}

test("the guide is served as markdown to agents, and as plain text to a browser page request", async ({ request }) => {
  const md = await request.get("/agent.md");
  expect(md.status()).toBe(200);
  expect(md.headers()["content-type"]).toContain("text/markdown");
  expect(await md.text()).toContain("# Hackable guide for AI assistants");
  const page = await request.get("/agent.md", { headers: { accept: "text/html,application/xhtml+xml,*/*;q=0.8" } });
  expect(page.headers()["content-type"]).toContain("text/plain");
  expect(await page.text()).toContain("# Hackable guide for AI assistants");
});

test("Copy prompt sits left of Share report, the same size, with the guide link under it", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "clipboard permissions");
  await stubLiveCalls(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Kai Mercer" }).click();
  await expect(page.locator("#report")).toBeVisible({ timeout: 10_000 });
  const copy = page.locator(".prompt-btn");
  const share = page.locator(".share-btn");
  await expect(copy).toHaveText("Copy prompt");
  await expect(share).toHaveText("Share report");
  await copy.scrollIntoViewIfNeeded();
  const [a, b] = [await copy.boundingBox(), await share.boundingBox()];
  expect(a && b).toBeTruthy();
  expect(a!.x + a!.width).toBeLessThanOrEqual(b!.x);
  expect(Math.abs(a!.width - b!.width)).toBeLessThan(1);
  expect(Math.abs(a!.height - b!.height)).toBeLessThan(1);
  const vw = page.viewportSize()!.width;
  expect(a!.x).toBeGreaterThanOrEqual(0);
  expect(b!.x + b!.width).toBeLessThanOrEqual(vw);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  const guide = page.locator(".share-guide");
  await expect(guide).toHaveAttribute("href", "/agent.md");
  const g = (await guide.boundingBox())!;
  expect(g.y).toBeGreaterThan(a!.y + a!.height - 1);
  expect(g.x + g.width).toBeLessThanOrEqual(a!.x + a!.width + 24);

  await copy.click();
  await expect(copy).toHaveText("Prompt copied");
  await expect(page.locator(".share-note")).toContainText("no passwords or personal details");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("https://mangle-hackable.vercel.app/agent.md");
  expect(text).toContain("Stolen login session: https://mangle-hackable.vercel.app/agent/patterns/pass-the-cookie.md");
  expect(text).toContain("Fake job coding test: https://mangle-hackable.vercel.app/agent/patterns/contagious-interview.md");
  const urls = [...text.matchAll(/https:\/\/mangle-hackable\.vercel\.app\/agent\/patterns\/[a-z0-9-]+\.md/g)].map((m) => m[0]);
  expect(urls.length).toBeGreaterThan(0);
  for (const url of urls) {
    const res = await page.request.get(new URL(url).pathname);
    expect(res.status(), url).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/markdown");
    const name = text.match(new RegExp(`^- (.+): ${url.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&")}$`, "m"))?.[1];
    expect(name).toBeTruthy();
    expect(await res.text()).toContain(`# ${name}`);
  }
  expect(text).toContain("My profile label: Crypto Worker.");
  expect(text).toMatch(/How technical I seem.*I work with code/);
  expect(text).not.toContain("Kai");
  expect(text).not.toMatch(/@|\/r\/|\?q=/);
  /* The label returns, and the size never moved. */
  await expect(copy).toHaveText("Copy prompt", { timeout: 4000 });
  const a2 = (await copy.boundingBox())!;
  expect(Math.abs(a2.width - a!.width)).toBeLessThan(1);
});

test("every pattern page and the llms.txt index are served", async ({ request }) => {
  const guide = await request.get("/agent.md");
  expect(guide.status()).toBe(200);
  const index = await request.get("/llms.txt");
  expect(index.status()).toBe(200);
  expect(index.headers()["content-type"]).toContain("text/plain");
  const list = await index.text();
  expect(list).toContain("# Hackable");
  const paths = [...list.matchAll(/\/agent\/patterns\/[a-z0-9-]+\.md/g)].map((m) => m[0]);
  expect(paths.length).toBeGreaterThan(20);
  for (const path of [...new Set(paths)]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/markdown");
    expect(await res.text()).toMatch(/^# /);
  }
  const missing = await request.get("/agent/patterns/not-a-pattern.md");
  expect(missing.status()).toBe(404);
});
