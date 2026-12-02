import { expect, test, type Page } from "@playwright/test";

/* A pattern opens a sheet (phones) or a modal (desktop) in place, from the catalogue and from a report, with
   further reading at the bottom. Its address /patterns?pattern=<id> opens it on load; Back and Esc close it. */

async function stubLiveCalls(page: Page) {
  await page.route("**/api/preload", (r) => r.fulfill({ status: 204 }));
  await page.route("**/api/flags", (r) => r.fulfill({ json: { flags: [] } }));
  await page.route("**/api/reason", (r) => r.fulfill({ json: { markdown: "", patterns: [] } }));
  await page.route("**/api/suggest", (r) => r.fulfill({ json: { groups: [], extras: {} } }));
}

const sheet = (page: Page) => page.getByRole("dialog", { name: "SIM swap" });

test("a catalogue card opens the pattern's sheet, which closes with Esc, the button, the backdrop and Back", async ({ page }, info) => {
  await page.goto("/patterns");
  const card = page.locator("li.pt-card#sim-swap");
  const opener = card.getByRole("link", { name: "SIM swap" });
  await expect(opener).toHaveAttribute("href", "/patterns?pattern=sim-swap");

  for (const close of ["Escape", "button", "backdrop", "Back"] as const) {
    await opener.click();
    await expect(sheet(page)).toBeVisible();
    await expect(page).toHaveURL(/\/patterns\?pattern=sim-swap$/);
    await expect(sheet(page).getByRole("heading", { level: 3, name: "How it plays out" })).toBeVisible();
    await expect(sheet(page).getByRole("heading", { level: 3, name: "What to do" })).toBeVisible();
    await expect(sheet(page).getByRole("heading", { level: 3, name: "Real cases" })).toBeVisible();
    await expect(sheet(page).locator('[role="img"]').first()).toBeVisible();
    if (close === "Escape") await page.keyboard.press("Escape");
    else if (close === "button") await sheet(page).getByRole("button", { name: "Close" }).click();
    else if (close === "backdrop") await page.mouse.click(info.project.name === "mobile" ? 195 : 6, 6);
    else await page.goBack();
    await expect(sheet(page)).toBeHidden();
    await expect(page).toHaveURL(/\/patterns$/);
    if (close !== "Back") await expect(opener).toBeFocused();
  }
});

test("the sheet ends with at least two further reading links, all https and opening in a new tab", async ({ page }) => {
  await page.goto("/patterns?pattern=pig-butchering");
  const reading = page.getByRole("dialog", { name: "Fake investment friendship" }).getByRole("region", { name: "Further reading" });
  await expect(reading).toBeVisible();
  const links = reading.getByRole("link");
  expect(await links.count()).toBeGreaterThanOrEqual(2);
  for (const href of await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")))) expect(href).toMatch(/^https:\/\//);
  for (const rel of await links.evaluateAll((els) => els.map((e) => `${e.getAttribute("target")} ${e.getAttribute("rel")}`))) expect(rel).toBe("_blank noopener noreferrer");
});

test("a card's own source links still go to their pages and do not open the sheet", async ({ page }) => {
  await page.goto("/patterns");
  const source = page.locator("li.pt-card#sim-swap .pt-refs a").first();
  await expect(source).toHaveAttribute("href", /^https:\/\//);
  await expect(source).toHaveAttribute("target", "_blank");
  await source.scrollIntoViewIfNeeded();
  const box = await source.boundingBox();
  const top = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("a")?.getAttribute("href"), [box!.x + box!.width / 2, box!.y + box!.height / 2]);
  expect(top, "the source link is what a click reaches").toBe(await source.getAttribute("href"));
});

test("the sheet's address opens it on load, and so does the older hash address", async ({ page }) => {
  await page.goto("/patterns?pattern=sim-swap");
  await expect(sheet(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet(page)).toBeHidden();
  await expect(page).toHaveURL(/\/patterns$/);

  await page.goto("/patterns#sim-swap");
  await expect(sheet(page)).toBeVisible();
});

test("an address for a pattern that does not exist, or a group tab hash, opens nothing", async ({ page }) => {
  await page.goto("/patterns?pattern=nope");
  await expect(page.getByRole("heading", { name: "Scam patterns" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/patterns#g-other");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Tab stays inside the open sheet", async ({ page }) => {
  await page.goto("/patterns?pattern=sim-swap");
  await expect(sheet(page)).toBeVisible();
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest("dialog.ps"))).toBe(true);
  }
});

test("on a phone it is a bottom sheet that a drag down closes; on desktop it is a centred modal", async ({ page }, info) => {
  await page.goto("/patterns?pattern=sim-swap");
  const panel = sheet(page).locator(".ps-panel");
  await expect(panel).toBeVisible();
  await expect(page.locator(".ps-loading")).toHaveCount(0);
  const vp = page.viewportSize()!;
  const box = (await panel.boundingBox())!;
  if (info.project.name === "mobile") {
    expect(Math.round(box.y + box.height), "sits on the bottom edge").toBe(vp.height);
    expect(Math.round(box.width)).toBe(vp.width);
    const grip = (await sheet(page).locator(".ps-grip").boundingBox())!;
    await page.mouse.move(grip.x + grip.width / 2, grip.y + 20);
    await page.mouse.down();
    await page.mouse.move(grip.x + grip.width / 2, grip.y + 80, { steps: 4 });
    await page.mouse.move(grip.x + grip.width / 2, grip.y + 260, { steps: 6 });
    await page.mouse.up();
    await expect(sheet(page)).toBeHidden();
  } else {
    expect(Math.abs(box.x + box.width / 2 - vp.width / 2), "centred across").toBeLessThan(2);
    expect(Math.abs(box.y + box.height / 2 - vp.height / 2), "centred down").toBeLessThan(2);
    await expect(sheet(page).locator(".ps-grip")).toBeHidden();
  }
});

test("a short drag springs back and leaves the sheet open", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "The drag is the phone sheet's.");
  await page.goto("/patterns?pattern=sim-swap");
  await expect(sheet(page)).toBeVisible();
  const grip = (await sheet(page).locator(".ps-grip").boundingBox())!;
  await page.mouse.move(grip.x + grip.width / 2, grip.y + 20);
  await page.mouse.down();
  await page.mouse.move(grip.x + grip.width / 2, grip.y + 50, { steps: 5 });
  await page.mouse.up();
  await expect(sheet(page)).toBeVisible();
  await expect.poll(() => sheet(page).locator(".ps-panel").evaluate((el) => el.getBoundingClientRect().bottom)).toBe(page.viewportSize()!.height);
});

test("with reduced motion the sheet does not animate in", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/patterns?pattern=sim-swap");
  await expect(sheet(page)).toBeVisible();
  expect(await sheet(page).evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
});

test("a report's pattern card opens the sheet in place, and Back closes it without restarting the report", async ({ page }) => {
  await stubLiveCalls(page);
  await page.goto(`/?q=${encodeURIComponent(JSON.stringify({ chips: ["Jensen Huang"] }))}`);
  const row = page.locator("#report .pr");
  await expect(row).toBeVisible({ timeout: 10_000 });
  const firstCard = row.locator(".pr-card").first();
  const name = (await firstCard.locator(".pr-tx b").textContent())!;
  const href = page.url();
  /* A restarted report would replace this element, and the mark with it. */
  await page.evaluate(() => document.querySelector("#report")!.setAttribute("data-kept", "yes"));

  for (const close of ["Escape", "Back"] as const) {
    await firstCard.click();
    const dialog = page.getByRole("dialog", { name });
    await expect(dialog).toBeVisible();
    expect(page.url(), "a report's address, with the person's search in it, is left alone").toBe(href);
    await expect(dialog.getByRole("region", { name: "Further reading" }).getByRole("link").first()).toBeVisible();
    if (close === "Escape") await page.keyboard.press("Escape");
    else await page.goBack();
    await expect(dialog).toBeHidden();
    expect(page.url()).toBe(href);
    await expect(page.locator("#report")).toBeVisible();
    await expect(page.locator("#report")).toHaveAttribute("data-kept", "yes");
    await expect(row.locator(".pr-card").first()).toBeVisible();
  }
  await expect(page.locator("#report .pr-card")).not.toHaveCount(0);
});

test("a pattern named in a report's references opens the sheet in place too", async ({ page }) => {
  await stubLiveCalls(page);
  await page.goto(`/?q=${encodeURIComponent(JSON.stringify({ chips: ["Jensen Huang"] }))}`);
  await expect(page.locator("#report .pr")).toBeVisible({ timeout: 10_000 });
  const ref = page.locator('#report a[href^="/patterns?pattern="]:not(.pr-card)').first();
  await expect(ref).toBeAttached();
  const href = page.url();
  const id = new URL((await ref.getAttribute("href"))!, "http://x").searchParams.get("pattern")!;
  await ref.scrollIntoViewIfNeeded();
  await ref.click();
  await expect(page.locator("dialog.ps[open]")).toBeVisible();
  await expect(page.locator("dialog.ps[open] h2")).not.toHaveText("");
  expect(page.url()).toBe(href);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.ps[open]")).toHaveCount(0);
  expect(id).toMatch(/^[a-z0-9-]+$/);
});

test("a downward swipe from the top of the text closes the phone sheet, and a swipe lower down only scrolls", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "The swipe is the phone sheet's.");
  await page.goto("/patterns?pattern=sim-swap");
  await expect(sheet(page)).toBeVisible();
  const cdp = await page.context().newCDPSession(page);
  const swipe = async (x: number, y0: number, y1: number) => {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: y0 }] });
    for (let i = 1; i <= 8; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y0 + ((y1 - y0) * i) / 8 }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  const scroll = sheet(page).locator(".ps-scroll");
  /* Scrolled down a little, a swipe down only scrolls back up. */
  await scroll.evaluate((el) => { el.scrollTop = 200; });
  await swipe(200, 300, 700);
  await expect(sheet(page)).toBeVisible();
  await scroll.evaluate((el) => { el.scrollTop = 0; });
  await swipe(200, 300, 700);
  await expect(sheet(page)).toBeHidden();
});
