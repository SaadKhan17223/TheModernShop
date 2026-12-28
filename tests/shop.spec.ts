import { existsSync, readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { VARIANTS } from "../src/config/basket";

/** Drags with a real mouse on laptops and real touch events on phones. */
async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }, touch: boolean, steps = 14) {
  const at = (k: number) => ({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k });
  if (!touch) { await page.mouse.move(from.x, from.y); await page.mouse.down(); for (let i = 1; i <= steps; i++) { const p = at(i / steps); await page.mouse.move(p.x, p.y); await page.waitForTimeout(16); } await page.waitForTimeout(150); await page.mouse.up(); return; }
  const cdp = await page.context().newCDPSession(page), send = (type: string, p?: { x: number; y: number }) => cdp.send("Input.dispatchTouchEvent", { type: type as "touchStart", touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
  await send("touchStart", from); for (let i = 1; i <= steps; i++) { await send("touchMove", at(i / steps)); await page.waitForTimeout(16); } await page.waitForTimeout(150); await send("touchEnd");
}
const centre = async (page: Page, sel: string, fy = 0.5) => { const b = (await page.locator(sel).first().boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height * fy }; };
/** The shelf photo closest to the middle of the screen. */
const onShelf = (page: Page) => page.evaluate(() => { const mid = document.querySelector(".shelf")!.getBoundingClientRect(), c = mid.left + mid.width / 2; const im = [...document.querySelectorAll<HTMLElement>(".slot-item img")].map((e) => ({ b: e.getBoundingClientRect(), id: (e.parentElement as HTMLElement).dataset.pid! })).sort((a, b) => Math.abs(a.b.left + a.b.width / 2 - c) - Math.abs(b.b.left + b.b.width / 2 - c))[0]; return { x: im.b.left + im.b.width / 2, y: im.b.top + im.b.height / 2, id: im.id }; });
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("modern-shop") ?? "{}").state as { items: { pid: string; x: number; z: number; y: number }[]; look: { mode: string; variant: string } });
async function open(page: Page) { await page.goto("/"); await page.waitForSelector("#loader", { state: "detached" }); if (await page.getByLabel("Stop the shelf moving").isVisible()) await page.getByLabel("Stop the shelf moving").click(); }
async function filterShelf(page: Page, name: string, isMobile: boolean) { if (isMobile) await page.locator(".chips").getByRole("button", { name, exact: true }).click(); else await page.getByLabel("Filter carousel by category").selectOption({ label: name }); }
/** Fills the basket before the page loads. */
const seed = (page: Page, items: object[], look = {}) => page.addInitScript(([i, l]) => { if (!localStorage.getItem("modern-shop")) localStorage.setItem("modern-shop", JSON.stringify({ state: { items: i, look: l }, version: 1 })); }, [items, look] as const);
const vase = { uid: "a", pid: "round-ceramic-vase-blue-green", x: 0, y: 0, z: 0.3, rot: 0, scale: 1 };

let errors: string[] = [];
test.beforeEach(({ page }) => { errors = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => m.type() === "error" && errors.push(m.text())); });
test.afterEach(() => expect(errors).toEqual([]));

for (const [w, h] of [[1920, 1080], [1440, 900], [1280, 640], [1024, 768], [768, 1024], [412, 915], [375, 667], [360, 640], [844, 390], [1366, 600], [320, 568]])
  test(`shelf, basket and checkout share one screen at ${w}x${h}`, async ({ page }, info) => {
    test.skip(info.project.name !== "laptop"); await page.setViewportSize({ width: w, height: h }); await seed(page, [vase]); await open(page);
    const box = async (s: string) => (await page.locator(s).first().boundingBox())!;
    for (const s of [".shelf", ".basket", ".slip-foot .btn"]) { const b = await box(s); expect(b.y, s).toBeGreaterThanOrEqual(0); expect(b.y + b.height, s).toBeLessThanOrEqual(h + 1); expect(b.x + b.width, s).toBeLessThanOrEqual(w + 1); }
    expect((await box(".basket")).height).toBeGreaterThan(110); expect((await box(".slot-item img")).height).toBeGreaterThan(20);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // Nothing overlaps: sidebar rows sit under each other, and the header stays above the shop floor.
    if (w > 900) expect(await page.locator(".side li").evaluateAll((l) => l.every((e, i) => { const im = e.querySelector("img, svg")!.getBoundingClientRect(), b = e.getBoundingClientRect(); return b.height >= 28 && im.height <= b.height + 1 && (!i || b.top >= l[i - 1].getBoundingClientRect().bottom - 1); }))).toBe(true);
    expect((await box(".search")).y + (await box(".search")).height).toBeLessThanOrEqual((await box(".floor")).y);
    // The page itself can't move, whatever tries to scroll it.
    await page.mouse.move(w / 2, h * 0.75); await page.mouse.wheel(0, 600); await page.evaluate(() => scrollTo(0, 500)); await page.waitForTimeout(100);
    expect(await page.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight, document.querySelector(".foot") ? 1 : 0])).toEqual([0, 0, 0]);
    if (w > 900) expect(await page.locator(".tabs-row").evaluate((e) => e.scrollWidth - e.clientWidth), "tabs").toBeLessThanOrEqual(0);
    if (w > 900) for (const s of [".side", ".panel"]) expect(await page.locator(s).evaluate((e) => e.scrollHeight - e.clientHeight), s).toBeLessThanOrEqual(1);
  });

test("sideways drag scrolls the shelf both ways and never ends", async ({ page, isMobile }) => {
  await open(page); const y = (await onShelf(page)).y, w = page.viewportSize()!.width, l = isMobile ? 40 : 420, r = w - (isMobile ? 40 : 160);
  const first = () => page.locator(".slot").first().getAttribute("data-i").then(Number), start = await first();
  for (let i = 0; i < 3; i++) await drag(page, { x: r, y }, { x: l, y }, isMobile); await page.waitForTimeout(500); const fwd = await first(); expect(fwd).toBeGreaterThan(start);
  for (let i = 0; i < 6; i++) await drag(page, { x: l, y }, { x: r, y }, isMobile); await page.waitForTimeout(500); expect(await first()).toBeLessThan(start);
  expect(await page.locator(".slot-item img").count()).toBeGreaterThan(2); expect((await saved(page))?.items ?? []).toHaveLength(0);
});
test("drag from the shelf into the basket", async ({ page, isMobile }) => {
  await open(page); const from = await onShelf(page); await drag(page, from, await centre(page, ".basket", 0.6), isMobile);
  await expect(page.locator(".cart-btn b")).toHaveText("1"); expect((await saved(page)).items[0].pid).toBe(from.id);
});
test("letting go outside the basket adds nothing", async ({ page, isMobile }) => {
  await open(page); const from = await onShelf(page); await drag(page, from, { x: from.x, y: from.y + 60 }, isMobile); await expect(page.locator(".cart-btn b")).toHaveText("0");
});
test("products can be moved inside the basket and stay there", async ({ page, isMobile }) => {
  await seed(page, [vase], { mode: "free" }); await open(page); await page.waitForTimeout(700);
  const c = await centre(page, ".basket", 0.6); await drag(page, c, { x: c.x + (isMobile ? 70 : 110), y: c.y - 6 }, isMobile);
  const s = await saved(page); expect(s.items).toHaveLength(1); expect(s.items[0].x).toBeGreaterThan(0.3); expect(s.look.mode).toBe("free");
});
test("dragging a product out of the basket removes it, and undo brings it back", async ({ page, isMobile }) => {
  await seed(page, [vase], { mode: "free" }); await open(page); await page.waitForTimeout(700);
  const c = await centre(page, ".basket", 0.6), up = await onShelf(page); await drag(page, c, { x: up.x, y: up.y }, isMobile);
  await expect(page.locator(".cart-btn b")).toHaveText("0"); await page.getByRole("button", { name: "Undo" }).click(); await expect(page.locator(".cart-btn b")).toHaveText("1");
});
test("basket styles and arrangement settings are remembered", async ({ page, isMobile }) => {
  await seed(page, [vase]); await open(page);
  if (isMobile) await page.getByRole("button", { name: "Customise basket" }).click(); await page.getByRole("radio", { name: "Crate" }).click(); await page.getByRole("tab", { name: "Arrange" }).click(); await page.getByRole("radio", { name: "Packed" }).click();
  await page.reload(); await page.waitForSelector("#loader", { state: "detached" }); expect((await saved(page)).look).toMatchObject({ variant: "crate", mode: "packed" });
});
test("category filters the shelf in place", async ({ page, isMobile }) => {
  await open(page); await filterShelf(page, "Shoes", isMobile);
  await expect(page.locator(".wall h1")).toHaveText("Shoes"); expect(new URL(page.url()).pathname).toBe("/");
});
test("a short category still scrolls endlessly", async ({ page, isMobile }) => {
  await open(page); await filterShelf(page, "Stationery", isMobile);
  const y = (await onShelf(page)).y, w = page.viewportSize()!.width, first = () => page.locator(".slot").first().getAttribute("data-i").then(Number), start = await first();
  for (let i = 0; i < 5; i++) await drag(page, { x: w - (isMobile ? 40 : 160), y }, { x: isMobile ? 40 : 420, y }, isMobile); await page.waitForTimeout(700); expect(await first()).toBeGreaterThan(start + 4);
  const edge = await page.locator(".slot").last().boundingBox(); expect(edge!.x + edge!.width).toBeGreaterThan(w - 20);
});
test("the shelf moves by itself, short lists too", async ({ page }) => {
  await page.goto("/"); await page.waitForSelector("#loader", { state: "detached" }); await page.getByLabel("Filter by price").selectOption("high"); const x = () => page.locator('[data-i="0"]').evaluate((e) => e.getBoundingClientRect().x);
  const a = await x(); await page.waitForTimeout(1500); expect(await x()).toBeLessThan(a - 5);
});
test("laptop: clicking a product opens its page", async ({ page, isMobile }) => { test.skip(isMobile); await open(page); const p = await onShelf(page); await page.mouse.click(p.x, p.y); await expect(page).toHaveURL(new RegExp(`/p/${p.id}$`)); });
test("phone: tap a product for a quick look and add it", async ({ page, isMobile }) => {
  test.skip(!isMobile); await open(page); const p = await onShelf(page); await page.touchscreen.tap(p.x, p.y); await expect(page.locator(".peek")).toBeVisible(); expect(new URL(page.url()).pathname).toBe("/");
  await page.locator(".peek").getByRole("button", { name: "Add to basket" }).click(); await expect(page.locator(".peek")).toHaveCount(0); await expect(page.locator(".cart-btn b")).toHaveText("1");
});
test("phone: the whole basket stays visible while customising", async ({ page, isMobile }) => {
  test.skip(!isMobile); await seed(page, [vase]); await open(page); await page.getByRole("button", { name: "Customise basket" }).click(); await page.waitForTimeout(300);
  const b = (await page.locator(".basket").boundingBox())!, p = (await page.locator(".panel").boundingBox())!; expect(b.y + b.height).toBeLessThanOrEqual(p.y + 1); expect(b.height).toBeGreaterThan(250); await page.getByRole("button", { name: "Done" }).click(); await expect(page.locator(".shelf")).toBeVisible();
});
test("sidebar collapses to icons and remembers it", async ({ page, isMobile }) => {
  test.skip(isMobile); await open(page); const w = () => page.locator(".side").evaluate((e) => e.getBoundingClientRect().width);
  await page.getByRole("button", { name: "Show category icons only" }).click(); await expect.poll(w).toBeLessThan(70);
  await page.reload(); await page.waitForSelector("#loader", { state: "detached" }); expect(await w()).toBeLessThan(70);
  await page.locator(".side").getByRole("button", { name: /Shoes/ }).click(); await expect(page).toHaveURL(/\/c\/shoes$/);
  await page.getByRole("button", { name: "Show category names" }).click(); await expect.poll(w).toBeGreaterThan(190);
});
test("search, product page, cart and checkout work like a normal shop", async ({ page }) => {
  await open(page); await page.getByRole("combobox", { name: "Search the shop" }).fill("olive"); await expect(page.locator("#hits").getByRole("option")).toHaveCount(1); await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("olive"); await page.getByRole("heading", { level: 3 }).getByRole("link").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Extra virgin olive oil, 250 ml"); await page.getByRole("button", { name: "Add to basket" }).first().click(); await page.locator("#cart-btn").click();
  await expect(page.locator(".lines li")).toHaveCount(1); await page.locator(".summary").getByRole("link", { name: "Checkout" }).click(); await page.getByRole("button", { name: "Place order" }).click(); await expect(page.locator(".field small")).toHaveCount(4);
  await page.getByLabel("Full name").fill("Test Shopper"); await page.getByLabel("Mobile number").fill("0300 1234567"); await page.getByLabel("Address").fill("House 1, Street 2"); await page.getByLabel("City").fill("Karachi"); await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Order placed"); await expect(page.locator(".done .sum dd")).toHaveText("Rs 1,350"); await expect(page.locator(".receipt .brief li")).toBeVisible(); await page.locator(".receipt summary").click(); await expect(page.locator(".receipt .brief li")).toBeHidden(); await expect(page.locator(".cart-btn b")).toHaveText("0");
});

test("the sidebar opens a category as a list and leaves the carousel alone", async ({ page, isMobile }) => {
  await open(page); if (isMobile) await page.getByRole("button", { name: "Categories", exact: true }).click(); await page.locator(".side").getByRole("button", { name: /Kitchen/ }).click();
  await expect(page).toHaveURL(/\/c\/kitchen$/); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kitchen"); await expect(page.locator(".card")).toHaveCount(12);
  await page.goBack(); await expect(page.locator(".wall h1")).toHaveText("Everything");
});

test("other pages still scroll", async ({ page }) => { await open(page); await page.goto("/c/kitchen"); await page.waitForSelector("#loader", { state: "detached" }); await page.evaluate(() => scrollTo(0, 400)); expect(await page.evaluate(() => scrollY)).toBeGreaterThan(100); });

test("adding from the shelf flies the photo into the basket and confirms on the button", async ({ page, isMobile }) => {
  await open(page); const b = page.locator(".ticket-add").nth(isMobile ? 1 : 2); await b.evaluate((e: HTMLElement) => e.click());
  await expect(page.locator(".ticket-add.done-add")).toHaveCount(1); await expect(page.locator(".flying")).toHaveCount(0); await expect(page.locator(".ticket-add.done-add")).toHaveCount(0); await expect(page.locator(".cart-btn b")).toHaveText("1");
});
test("theme change and page changes work with and without motion", async ({ page, isMobile }) => {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion }); await open(page); if (isMobile) await page.getByRole("button", { name: "Categories", exact: true }).click();
    await page.locator(isMobile ? ".side .themes" : ".top .themes").getByRole("radio", { name: reducedMotion === "reduce" ? "Lemon" : "Sky" }).click(); await expect(page.locator("html")).toHaveAttribute("data-theme", reducedMotion === "reduce" ? "lemon" : "sky");
    await page.goto("/c/home"); await page.waitForSelector("#loader", { state: "detached" }); await page.locator(".card h3 a").first().click(); await expect(page.locator(".product-img img")).toBeVisible(); await page.goBack(); await expect(page.locator(".card").first()).toBeVisible();
  }
});

test("a card's Add button becomes a stepper, and free delivery progress shows on the shop floor", async ({ page, isMobile }) => {
  await page.goto("/c/shoes"); await page.waitForSelector("#loader", { state: "detached" }); const card = page.locator(".card").first(); await card.getByRole("button", { name: /^Add / }).click();
  await card.getByRole("button", { name: "One more" }).click(); await expect(card.locator(".qty span")).toHaveText("2"); await card.getByRole("button", { name: "One less" }).click(); await card.getByRole("button", { name: /^Remove / }).click(); await expect(card.getByRole("button", { name: /^Add / })).toBeVisible();
  await card.getByRole("button", { name: /^Add / }).click(); await page.locator(".logo").click(); if (!isMobile) await expect(page.locator(".free")).toContainText("Rs 2,001 away from free delivery");
});
test("photos stay inside their tiles", async ({ page }) => {
  await seed(page, [vase, { ...vase, uid: "o", pid: "extra-virgin-olive-oil-250-ml" }]); await open(page);
  expect(await page.locator(".side-img img, .slip .tile img").evaluateAll((l) => l.every((e) => { const a = e.getBoundingClientRect(), b = e.parentElement!.getBoundingClientRect(); return a.height <= b.height + 0.5 && a.bottom <= b.bottom + 0.5; }))).toBe(true);
});

test("banner titles never touch the photos, and no word is split across lines", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop"); test.setTimeout(180_000);
  for (const path of ["/shop", ...["gifts", "electronics", "phones", "bags", "accessories", "shoes", "beauty", "grocery", "kitchen", "home", "sports", "toys", "tools", "stationery"].map((c) => `/c/${c}`)]) {
    await page.setViewportSize({ width: 980, height: 900 }); await page.goto(path); await page.waitForSelector("#loader", { state: "detached" });
    for (const width of [1440, 1100, 980, 905, 768, 412, 360, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const bad = await page.evaluate(() => {
        const out: string[] = [], h = document.querySelector(".hero h1")!, r = document.createRange(); r.selectNodeContents(h); const t = r.getBoundingClientRect(), row = document.querySelector(".hero-row")!.getBoundingClientRect();
        for (const im of document.querySelectorAll(".hero-row img")) { const b = im.getBoundingClientRect(); if (b.top < row.bottom - 1 && b.left < t.right) out.push("photo over title"); }
        for (const el of document.querySelectorAll("h1, h3 a, .card-foot b, .btn")) for (const n of el.childNodes) if (n.nodeType === 3) for (const m of n.textContent!.matchAll(/[^\s-]+/g)) { r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); if (new Set([...r.getClientRects()].map((c) => Math.round(c.top))).size > 1) out.push(`split: ${m[0]}`); }
        if (document.documentElement.scrollWidth > innerWidth) out.push("page wider than screen"); return out;
      });
      expect(bad, `${path} at ${width}px`).toEqual([]);
    }
  }
});

// ───────── Gifts and bouquets ─────────
const gift = (pid: string, i: number) => ({ uid: `g${i}`, pid, x: 0, y: 0, z: 0, rot: 0, scale: 1 });
const GIFTS = ["red-rose-single-stem", "pink-rose-single-stem", "brown-teddy-bear-33-cm", "swiss-milk-chocolate-bar-100-g"].map(gift);
async function bouquetTab(page: Page, isMobile: boolean) { if (isMobile) await page.locator(".basket-btn.custom").click(); await page.getByRole("tab", { name: "Bouquet" }).click(); }

test("bouquets stay locked for an empty or mixed basket", async ({ page, isMobile }) => {
  await seed(page, [...GIFTS, vase]); await open(page); await expect(page.getByRole("button", { name: "Make a bouquet" })).toHaveCount(0); await bouquetTab(page, isMobile);
  await expect(page.getByRole("radio", { name: "Paper cone" })).toBeDisabled(); await expect(page.locator(".lock")).toContainText("the 1 item that isn't a gift");
  await page.evaluate(() => localStorage.setItem("modern-shop", JSON.stringify({ state: { items: [], look: { variant: "vase" } }, version: 1 }))); await page.reload(); await page.waitForSelector("#loader", { state: "detached" }); await bouquetTab(page, isMobile);
  await expect(page.getByRole("radio", { name: "Glass vase" })).toBeDisabled(); await expect(page.getByRole("img", { name: "An empty basket" })).toBeVisible();
});
test("all gifts unlock bouquets, and the choice is remembered", async ({ page, isMobile }) => {
  await seed(page, GIFTS); await open(page); await page.getByRole("button", { name: "Make a bouquet" }).click(); await expect(page.getByRole("img", { name: "Your bouquet with 4 items" })).toBeVisible();
  await bouquetTab(page, isMobile); await page.getByRole("radio", { name: "Hat box" }).click(); await page.getByRole("tab", { name: "Arrange" }).click(); await page.getByRole("radio", { name: "Fan" }).click();
  await page.reload(); await page.waitForSelector("#loader", { state: "detached" }); expect((await saved(page)).look).toMatchObject({ variant: "hatbox", mode: "showcase" });
});
test("adding something that isn't a gift moves everything back to the last basket, with undo", async ({ page, isMobile }) => {
  await seed(page, GIFTS, { variant: "cone", basket: { variant: "crate", color: 1 } }); await open(page); await filterShelf(page, "Shoes", isMobile);
  await page.locator(".ticket-add").nth(1).evaluate((e: HTMLElement) => e.click()); await expect(page.locator(".toast")).toContainText("gifts only"); expect((await saved(page)).look).toMatchObject({ variant: "crate", mode: "rows" });
  await page.getByRole("button", { name: "Undo" }).click(); expect((await saved(page)).look.variant).toBe("cone"); expect((await saved(page)).items).toHaveLength(4);
});
test("taking out the last non-gift unlocks bouquets", async ({ page }) => {
  await seed(page, [...GIFTS, vase]); await page.goto("/cart"); await page.waitForSelector("#loader", { state: "detached" }); await page.getByRole("button", { name: /Remove Round ceramic vase/ }).click(); await page.locator(".logo").click(); await expect(page.getByRole("button", { name: "Make a bouquet" })).toBeVisible();
});
test("gifts can be placed by hand in a bouquet and dragged out", async ({ page, isMobile }) => {
  await seed(page, [{ ...GIFTS[0], y: 0.4, z: 0.3 }, { ...GIFTS[1], x: -0.9, y: 0.2, z: 0.3 }], { variant: "handtied", mode: "free" }); await open(page); await page.waitForTimeout(900);
  const b = (await page.locator(".basket").boundingBox())!, from = { x: b.x + b.width / 2, y: b.y + b.height * 0.42 }; await drag(page, from, { x: from.x + 45, y: from.y - 25 }, isMobile);
  let s = await saved(page); expect(s.items).toHaveLength(2); expect(s.items[0].x).toBeGreaterThan(0.2); expect(s.items[0].y).toBeGreaterThan(0.45);
  const up = await onShelf(page); await page.waitForTimeout(400); await drag(page, { x: from.x + 45, y: from.y - 25 }, { x: up.x, y: up.y }, isMobile); s = await saved(page); expect(s.items).toHaveLength(1);
});
test("gifts can be narrowed to flowers", async ({ page, isMobile }) => {
  await open(page); await filterShelf(page, "Gifts", isMobile);
  await page.getByRole("button", { name: "Flowers", exact: true }).click(); await expect(page.locator(".shelf")).toHaveAttribute("aria-label", "Gifts, 12 products");
});

// ───────── Sharing, gifts and link previews
const byHand = [{ ...vase, x: -0.62, z: 0.21, rot: 24, scale: 1.3 }, { uid: "b", pid: "denim-sneakers-blue", x: 0.7, y: 0.3, z: -0.2, rot: -12, scale: 0.8 }, { uid: "c", pid: "denim-sneakers-blue", x: 0.1, y: 0, z: 0.4, rot: 0, scale: 1 }];
test("a shared basket opens on another device exactly as it was arranged, and undo brings back your own", async ({ page, browser }) => {
  await seed(page, byHand, { variant: "crate", color: 3, mode: "free", spacing: 0.4, itemSize: 1.15, snap: false }); await open(page);
  await page.getByRole("button", { name: "Share this basket" }).click(); const url = await page.getByLabel("Link", { exact: true }).inputValue(); expect(url).toMatch(/\/b\/crate\/[0-9A-Za-z]+$/);
  expect(await page.getByRole("link", { name: "Send on WhatsApp" }).getAttribute("href")).toContain(encodeURIComponent(url));
  const c = await browser.newContext({ viewport: page.viewportSize() }), p = await c.newPage(); await seed(p, [vase]); await p.goto(url); await p.waitForSelector("#loader", { state: "detached" });
  await expect(p.locator(".summary .brief li")).toHaveCount(2); expect((await saved(p)).items).toHaveLength(1); await p.getByRole("button", { name: "Change it first" }).click(); await expect(p).toHaveURL(/\/$/);
  await expect.poll(async () => (await saved(p)).items.length).toBe(3); const got = await saved(p) as unknown as { items: typeof byHand; look: Record<string, unknown> };
  expect(got.look).toMatchObject({ variant: "crate", color: 3, mode: "free" }); expect(got.look.itemSize).toBeCloseTo(1.15);
  got.items.forEach((it, i) => { expect(it.pid).toBe(byHand[i].pid); for (const k of ["x", "y", "z", "scale"] as const) expect(Math.abs(it[k] - byHand[i][k])).toBeLessThan(0.002); expect(Math.abs(it.rot - byHand[i].rot)).toBeLessThan(0.1); });
  await p.getByRole("button", { name: "Undo" }).click(); await expect.poll(async () => (await saved(p)).items.map((i) => i.pid)).toEqual([vase.pid]); await c.close();
});
test("a broken basket link says so instead of failing", async ({ page }) => {
  for (const bad of ["/b/crate/10086Ofk", "/b/nothing/10086Ofkx", "/b/crate/%7E", "/b/crate"]) { await page.goto(bad); await page.waitForSelector("#loader", { state: "detached" }); await expect(page.getByRole("heading", { level: 1 }), bad).toHaveText("This basket didn't open"); }
});
test("a gift order takes a card message and a chosen day", async ({ page }) => {
  await seed(page, [vase]); await page.goto("/checkout"); await page.waitForSelector("#loader", { state: "detached" }); await expect(page.getByText("Cash on delivery", { exact: true })).toBeVisible();
  await page.getByLabel("It's a gift").check(); await page.getByLabel("On a day you choose").check(); await expect(page.getByText("Cash on delivery", { exact: true })).toHaveCount(0); await page.getByRole("button", { name: "Send this basket" }).click(); await expect(page.locator(".field small")).toHaveCount(7);
  for (const [l, v] of [["Their full name", "Ayesha Malik"], ["Their mobile number", "0300 1234567"], ["Their address", "House 1, Street 2"], ["Their city", "Lahore"], ["Your name", "Saad Khan"], ["Your mobile number", "0300 1234567"], ["Message on the card", "Happy birthday!"]]) await page.getByLabel(l).fill(v);
  const day = page.getByLabel("Deliver on"), min = (await day.getAttribute("min"))!; await day.fill("2020-01-01"); await page.getByRole("button", { name: "Send this basket" }).click(); await expect(page.locator(".field small")).toHaveCount(1);
  await day.fill(min); await page.getByRole("button", { name: "Send this basket" }).click(); await expect(page.locator(".gift-card")).toContainText("Happy birthday!"); await expect(page.locator(".gift-card")).toContainText("From Saad to Ayesha"); await expect(page.locator(".receipt-facts")).toContainText("to Lahore");
  expect(await page.evaluate(() => localStorage.getItem("modern-shop"))).not.toContain("1234567");
});
test("every product, category and basket has its own link preview", () => {
  test.skip(test.info().project.name !== "laptop"); const list: { id: string; name: string }[] = JSON.parse(readFileSync("public/data/products.json", "utf8")), read = (f: string) => readFileSync(`dist/${f}`, "utf8"), pic = (h: string) => new URL(h.match(/og:image" content="([^"]+)"/)![1]).pathname;
  for (const p of list) { const h = read(`p/${p.id}/index.html`); expect(h).toContain(`<meta property="og:title" content="${p.name.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" />`); expect(existsSync("dist" + pic(h)), p.id).toBe(true); }
  const rule = JSON.parse(readFileSync("vercel.json", "utf8")).rewrites[0].source.match(/\(([^)]+)\)/)[1].split("|"); expect(rule).toEqual(VARIANTS.map((v) => v.id)); for (const v of rule) expect(existsSync("dist" + pic(read(`b/${v}.html`)))).toBe(true);
  const hash = (id: string) => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h % 62 ** 4; }; expect(new Set(list.map((p) => hash(p.id))).size, "two products share a link code: rename one id").toBe(list.length);
});

test("phone filters: categories never run into the price pill, and the chosen one stays in view", async ({ page, isMobile }) => {
  test.skip(!isMobile); await open(page);
  for (const width of [412, 360, 320]) {
    await page.setViewportSize({ width, height: 780 }); const strip = (await page.locator(".chips").boundingBox())!, price = (await page.locator(".price-pick").boundingBox())!;
    expect(strip.x + strip.width).toBeLessThanOrEqual(price.x); expect(price.x + price.width).toBeLessThanOrEqual(width); expect(price.width).toBeLessThan(100);
    for (const name of ["Stationery", "Phone accessories", "Everything"]) {
      await page.locator(".chips").getByRole("button", { name, exact: true }).evaluate((e: HTMLElement) => e.click());
      await expect.poll(async () => { const b = (await page.locator('.chips > [aria-pressed="true"]').first().boundingBox())!; return b.x >= strip.x - 1 && b.x + b.width <= strip.x + strip.width - 10; }, { message: `${name} at ${width}px` }).toBe(true);
    }
  }
  await page.locator(".chips").getByRole("button", { name: "Tools", exact: true }).evaluate((e: HTMLElement) => e.click()); await page.goto("/shop"); await page.waitForSelector("#loader", { state: "detached" });
  await page.goto("/"); await page.waitForSelector("#loader", { state: "detached" }); await page.getByLabel("Filter by price").selectOption("low"); await expect(page.locator(".price-pick")).toHaveClass(/on/);
});

test("the basket hint stays between the side cards", async ({ page }, info) => {
  test.skip(info.project.name !== "laptop"); await open(page);
  for (const [width, height] of [[1440, 900], [1280, 640], [1024, 768], [980, 2000], [905, 700]]) {
    await page.setViewportSize({ width, height }); const [hint, left, right] = await Promise.all([".basket-hint", ".panel", ".slip"].map(async (s) => (await page.locator(s).boundingBox())!));
    expect(hint.x, `${width}px`).toBeGreaterThanOrEqual(left.x + left.width - 1); expect(hint.x + hint.width, `${width}px`).toBeLessThanOrEqual(right.x + 1);
  }
});
