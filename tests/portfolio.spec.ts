import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const routes = [
  "",
  "/it",
  "/it/klub-szachowy-c4",
  "/it/mictopc",
  "/it/mr-pharmaceuticals",
  "/it/naturalny-koszyk-b2b",
  "/mechanical",
  "/mechanical/naca-4412-airfoil-cfd",
  "/privacy",
  "/tutoring",
];
const mobileViewport = { width: 390, height: 900 };
const desktopViewport = { width: 1440, height: 900 };
const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

function trackClientErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat|React error #41[89]/i.test(message.text())) {
      errors.push(message.text());
    }
  });
  return errors;
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test.describe(`routes with motion preference ${reducedMotion}`, () => {
    test.use({
      reducedMotion,
      viewport: reducedMotion === "reduce" ? mobileViewport : desktopViewport,
    });

    for (const locale of ["pl", "en"]) {
      for (const route of routes) {
        const path = `/${locale}${route}`;
        test(path, async ({ page }) => {
          const errors = trackClientErrors(page);
          const response = await page.goto(path);
          expect(response?.status()).toBe(200);
          await expect(page.locator("html")).toHaveAttribute("lang", locale);
          await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
          await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://www.mateuszwiewiora.pl${path}`);

          // A header action exercises React after the initial HTML is hydrated.
          const trigger = page.getByRole("button", { name: /otwórz menu|open menu/i });
          if (reducedMotion === "reduce") {
            await trigger.click();
            await expect(page.getByRole("dialog")).toBeVisible();
            await page.keyboard.press("Escape");
            await expect(trigger).toBeFocused();
          } else {
            await page.locator("header a[href$='#contact']:visible").click();
            await expect(page).toHaveURL(new RegExp(`/${locale}#contact$`));
          }
          expect(errors).toEqual([]);
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
        });
      }
    }
  });
}

test("desktop navigation enters a world and changes language", async ({ page }) => {
  await page.setViewportSize(desktopViewport);
  await page.goto("/pl");
  await page.locator('header a[href="/pl/it"]:visible').click();
  await expect(page).toHaveURL(/\/pl\/it$/);
  await page.locator('header a[href="/en/it"]:visible').click();
  await expect(page).toHaveURL(/\/en\/it$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("public routes return the security headers and the legacy redirects", async ({ request }) => {
  const home = await request.get("/pl");
  expect(home.status()).toBe(200);
  const headers = home.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).toContain("object-src 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("camera=()");
  expect(headers["x-powered-by"]).toBeUndefined();

  for (const [source, target] of [["/", "/pl"], ["/polityka-prywatnosci", "/pl/privacy"]]) {
    const redirect = await request.get(source, { maxRedirects: 0 });
    expect(redirect.status()).toBe(308);
    expect(redirect.headers().location).toBe(target);
  }
  const unknown = await request.get("/pl/it/missing-project");
  expect(unknown.status()).toBe(404);
});

test("mobile navigation enters a world and marks the active link", async ({ page }) => {
  await page.setViewportSize(mobileViewport);
  await page.goto("/pl");
  const openMenu = page.getByRole("button", { name: "Otwórz menu" });
  await openMenu.click();
  const dialog = page.getByRole("dialog");
  await dialog.locator('a[href="/pl/mechanical"]').click();
  await expect(page).toHaveURL(/\/pl\/mechanical$/);
  await expect(dialog).toBeHidden();
  await openMenu.click();
  await expect(dialog.locator('a[href="/pl/mechanical"]')).toHaveAttribute("aria-current", "page");
});

test("IT and tutoring show alternatives when WebGL is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(target, canvas, args: [string, ...unknown[]]) {
        if (["webgl", "webgl2", "experimental-webgl"].includes(args[0])) return null;
        return Reflect.apply(target, canvas, args);
      },
    });
  });
  await page.goto("/pl/it");
  await expect(page.getByRole("img", { name: "Warstwy procesora MW-X9" })).toBeVisible();
  await expect(page.getByText(/dotknij aby rozłożyć/i)).toBeHidden();

  await page.goto("/pl/tutoring");
  await expect(page.getByRole("img", { name: /funkcja/i })).toBeVisible();
  await page.getByRole("button", { name: /przekrój/i }).click();
  await expect(page.getByRole("img", { name: /przekrój/i })).toBeVisible();
});

for (const viewport of [mobileViewport, desktopViewport]) {
  for (const path of ["/pl", "/pl/tutoring", "/pl/mechanical/naca-4412-airfoil-cfd", "/en/it"]) {
    test(`WCAG AA checks for ${path} at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-world", path.includes("tutoring") ? "tutor" : path.includes("mechanical") ? "mech" : path.includes("/it") ? "it" : "hub");
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const { violations } = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
      expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
    });
  }
}

test("IT restores its illustration on WebGL context loss", async ({ page }) => {
  await page.goto("/pl/it");
  const supported = await page.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl2")));
  test.skip(!supported, "WebGL 2 unavailable on this runner");
  const canvas = page.locator("main canvas").first();
  await expect(canvas).toBeVisible({ timeout: 10000 });
  const diagram = page.getByRole("img", { name: "Warstwy procesora MW-X9" });
  await expect(diagram).toBeHidden();
  await canvas.dispatchEvent("webglcontextlost", { bubbles: false });
  await expect(diagram).toBeVisible();
  await expect(canvas).toHaveCount(0);
});
