import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ baseURL: process.env.URL || "http://localhost:4173" });

// Representative public routes covered by the design lock and Lighthouse loop.
const PAGES = [
  "/",
  "/blog",
  "/about",
  "/books",
  "/movies",
  "/gallery",
  "/photos",
  "/uses",
  "/outfits",
];
const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];

async function walkAndLoad(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
    await document.fonts.ready;
    const images = [...document.images].filter(
      (image) =>
        image.getClientRects().length > 0 &&
        getComputedStyle(image).visibility !== "hidden",
    );
    await Promise.race([
      Promise.all(
        images.map((i) =>
          i.complete
            ? 0
            : new Promise((r) => {
                i.onload = i.onerror = r;
              }),
        ),
      ),
      new Promise((r) => setTimeout(r, 20000)),
    ]);
  });
  await page
    .waitForLoadState("networkidle", { timeout: 10000 })
    .catch(() => {});
}

function dynamicMasks(page: Page): Locator[] {
  const masks: Locator[] = [
    page.locator('[role="region"][aria-label="Current time"]'),
  ];
  return masks;
}

for (const path of PAGES) {
  for (const vp of VIEWPORTS) {
    test(`${path} @ ${vp.width}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize(vp);
      await page.goto(path, { waitUntil: "domcontentloaded" });
      // The signature intro is bypassed for reduced motion; make sure it is gone.
      await page
        .locator('[role="dialog"][aria-label^="Welcome"]')
        .waitFor({ state: "detached", timeout: 5000 })
        .catch(() => {});
      await walkAndLoad(page);
      const masks = dynamicMasks(page);
      const visibleMasks: Locator[] = [];
      for (const mask of masks) {
        if ((await mask.count()) > 0) visibleMasks.push(mask);
      }
      await expect(page).toHaveScreenshot({
        fullPage: true,
        animations: "disabled",
        maxDiffPixelRatio: 0.001,
        mask: visibleMasks,
      });
    });
  }
}

test.describe("interactions", () => {
  test("theme toggle changes the document theme and persists", async ({
    page,
  }) => {
    await page.goto("/about", { waitUntil: "domcontentloaded" });
    const toggle = page.getByRole("button", {
      name: /Switch to dark mode|Switch to light mode/,
    });
    await expect(toggle).toBeVisible();
    const before = await page.evaluate(() =>
      document.documentElement.classList.contains("dark"),
    );
    await toggle.click();
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.classList.contains("dark")),
      )
      .not.toBe(before);
    await page.reload({ waitUntil: "networkidle" });
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.classList.contains("dark")),
      )
      .not.toBe(before);
  });

  test("blog year tabs switch the visible posts", async ({ page }) => {
    await page.goto("/blog", { waitUntil: "domcontentloaded" });
    const tabs = page.getByRole("tab");
    const count = await tabs.count();
    expect(count).toBeGreaterThan(1);
    const firstPanel = await page.getByRole("tabpanel").innerText();
    await tabs.nth(1).click();
    await expect
      .poll(() => page.getByRole("tabpanel").innerText())
      .not.toBe(firstPanel);
  });

  test("hovering More temporarily hides the Home highlight", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const home = page.locator('footer nav a[href="/"]');
    const highlight = home.locator('span[aria-hidden="true"]');
    const more = page.locator("footer summary");
    await expect(highlight).toBeVisible();
    await more.hover();
    await expect(highlight).toBeHidden();
    await expect(more.locator("[data-navigation-pill]")).toBeVisible();
    await expect(home).toHaveAttribute("aria-current", "page");
    await page.mouse.move(2, 2);
    await expect(highlight).toBeVisible();
  });

  test("footer More navigation opens", async ({ page }) => {
    await page.goto("/about", { waitUntil: "domcontentloaded" });
    const details = page.locator("footer details.footer-more");
    const trigger = details.locator("summary");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    const blog = page.locator('footer nav a[href="/blog"]');
    await expect(blog).toBeVisible();
    expect((await trigger.boundingBox())!.y).toBe((await blog.boundingBox())!.y);
    await trigger.click();
    await expect(details).toHaveAttribute("open", "");
    await expect(details.getByRole("link")).toHaveCount(6);
    await details.getByRole("link", { name: "Seen" }).focus();
    await page.keyboard.press("ArrowDown");
    await expect(details.getByRole("link", { name: "Fun" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(details.locator("summary")).toBeFocused();
    await expect(details).not.toHaveAttribute("open", "");
    await details.locator("summary").press("Enter");
    await details.getByRole("button", { name: "Close folder" }).click();
    await expect(details).not.toHaveAttribute("open", "");
  });

  test("movies year dialog opens and closes", async ({ page }) => {
    await page.goto("/movies", { waitUntil: "networkidle", timeout: 60_000 });
    const viewAll = page.getByRole("button", { name: /View all .* films/ }).first();
    await viewAll.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Close films" }).click();
    await expect(dialog).not.toBeVisible();
  });

  test("gallery arrow keys change the active photo", async ({ page }) => {
    await page.goto("/gallery", { waitUntil: "domcontentloaded" });
    const grid = page.getByRole("group", { name: "All photos" });
    await grid.waitFor();
    const activeBefore = await grid
      .locator('button[aria-pressed="true"]')
      .getAttribute("aria-label");
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() =>
        grid.locator('button[aria-pressed="true"]').getAttribute("aria-label"),
      )
      .not.toBe(activeBefore);
  });
});

test.describe("motion interactions", () => {
  test.use({ reducedMotion: "no-preference" });

  test("footer pill slides between Photos and More", async ({ page }) => {
    await page.goto("/about", { waitUntil: "domcontentloaded" });
    const photos = page.locator('footer nav a[href="/photos"]');
    const more = page.locator("footer summary");
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await photos.hover();
    const pill = "[data-navigation-pill]";
    await expect(photos.locator(pill)).toHaveCSS("transform", "none");
    for (const target of [more, photos]) {
      await target.hover();
      const moving = target.locator(pill);
      await expect(moving).toBeAttached();
      await expect(moving).not.toHaveCSS("transform", "none", { timeout: 500 });
      await expect(moving).toHaveCSS("transform", "none");
      await expect(page.locator(pill)).toHaveCount(1);
    }
    await more.click();
    await page.mouse.move(2, 2);
    await expect(more.locator(pill)).toBeVisible();
  });

  test("footer More folder reverses mid-close on narrow screens", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/about", { waitUntil: "domcontentloaded" });
    const details = page.locator("footer details.footer-more");
    const trigger = details.locator("summary");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    const panel = details.locator(":scope > div");
    await expect(panel).toHaveCSS("opacity", "1");
    await expect(panel).toHaveCSS("transform", "none");
    await trigger.click();
    // Reopen while the window is still converging on the off-center icon.
    await page.waitForFunction(() => {
      const panel = document.querySelector("footer details.footer-more[open] > div");
      return panel?.hasAttribute("data-warp") && panel.getBoundingClientRect().width < 100;
    }, undefined, { timeout: 2000 });
    await trigger.click();
    await expect(panel).toHaveCSS("opacity", "1");
    await expect(panel).toHaveCSS("transform", "none");
    await expect(panel).not.toHaveAttribute("data-warp", "");
    await expect(panel).toBeInViewport({ ratio: 1 });
    await page.mouse.click(2, 2);
    await expect(details).not.toHaveAttribute("open", "");
  });

  test("signature intro can be skipped with Escape", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const intro = page.locator('[role="dialog"][aria-label^="Welcome"]');
    if (await intro.isVisible().catch(() => false)) {
      await page.keyboard.press("Escape");
      await expect(intro).toBeHidden();
    }
    await expect(page.getByRole("heading", { name: "Naveen Bandarage" })).toBeVisible();
  });
});
