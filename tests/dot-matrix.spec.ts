import { expect, test } from "@playwright/test";

/**
 * Фон с цифрами и знаками должен работать и без WebGL2:
 * в этом случае рисуется статичный точечный фон, а страница не падает.
 */

test("обычная загрузка: фон на WebGL2, страница живая", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/");
  await page.getByTestId("continue-in-browser").click();

  await expect(page.getByTestId("test-card").first()).toBeVisible();
  await expect(page.locator("body")).not.toHaveText("");
  expect(errors).toEqual([]);

  await page.screenshot({
    path: "test-results/dot-matrix-webgl2.png",
    fullPage: false,
  });
});

test("без WebGL2: фолбэк-фон вместо белого экрана", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    // @ts-expect-error — подменяем сигнатуру ради теста
    HTMLCanvasElement.prototype.getContext = function (
      type: string,
      ...rest: unknown[]
    ) {
      if (type === "webgl2") return null;
      return original.call(this, type, ...rest);
    };
  });

  await page.goto("/");
  await page.getByTestId("continue-in-browser").click();

  await expect(page.getByTestId("test-card").first()).toBeVisible();
  await expect(page.getByTestId("dot-matrix-fallback")).toBeVisible();
  expect(errors).toEqual([]);

  await page.screenshot({
    path: "test-results/dot-matrix-fallback.png",
    fullPage: false,
  });
});
