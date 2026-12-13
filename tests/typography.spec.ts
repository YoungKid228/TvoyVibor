import { expect, test } from "@playwright/test";

test("основной текст тёмный и набран Medeo Mono", async ({ page }) => {
  await page.goto("/");
  const sample = page.locator("p.text-stone-600").first();
  await expect(sample).toBeVisible();

  const style = await sample.evaluate((el) => {
    const s = getComputedStyle(el);
    return { font: s.fontFamily, color: s.color };
  });

  expect(style.font).toContain("Medeo Mono");
  const channels = style.color.match(/\d+/g)?.map(Number) ?? [];
  expect(channels.length).toBe(3);
  expect(Math.max(...channels)).toBeLessThanOrEqual(90);
});

test("весь текст, включая карточки и заголовки, использует Medeo Mono", async ({
  page,
}) => {
  await page.goto("/");
  const fonts = await page.evaluate(() => {
    const families = (selector: string) =>
      [...document.querySelectorAll(selector)].map(
        (el) => getComputedStyle(el).fontFamily,
      );
    return {
      card: families(".pixel-card p"),
      heading: families("h1"),
      button: families("button"),
    };
  });

  expect(fonts.card.length).toBeGreaterThan(0);
  expect(fonts.heading.length).toBeGreaterThan(0);
  expect(fonts.button.length).toBeGreaterThan(0);
  expect([...fonts.card, ...fonts.heading, ...fonts.button].join(" ")).not.toContain(
    "Minecraft",
  );
});
