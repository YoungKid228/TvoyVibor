import { expect, test } from "@playwright/test";

function parseRgb(value: string): number[] {
  return (value.match(/\d+/g) ?? []).slice(0, 3).map(Number);
}

function luminance([r, g, b]: number[]): number {
  const channel = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(fg: string, bg: string): number {
  const a = luminance(parseRgb(fg));
  const b = luminance(parseRgb(bg));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

async function textStyle(locator: import("@playwright/test").Locator) {
  return locator.evaluate((el) => {
    let node: Element | null = el;
    let bg = "rgba(0, 0, 0, 0)";
    while (node && (bg === "rgba(0, 0, 0, 0)" || bg === "transparent")) {
      bg = getComputedStyle(node).backgroundColor;
      node = node.parentElement;
    }
    return {
      font: getComputedStyle(el).fontFamily,
      color: getComputedStyle(el).color,
      bg,
    };
  });
}

test("текст контрастен на фоне страницы и в карточках", async ({ page }) => {
  await page.goto("/");

  for (const selector of ["p.text-stone-600", ".pixel-card p"]) {
    const sample = page.locator(selector).first();
    await expect(sample).toBeVisible();
    const style = await textStyle(sample);

    expect(style.font).toContain("Medeo Mono");
    expect(contrast(style.color, style.bg)).toBeGreaterThanOrEqual(4.5);
  }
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
