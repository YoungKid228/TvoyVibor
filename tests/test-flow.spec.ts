import { expect, test } from "@playwright/test";

const SCHOOL_STATEMENTS = 20;

async function startTest(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByTestId("continue-in-browser").click();
  await page.getByTestId("test-card").first().click();
  await page.getByTestId("next-btn").click(); // «Начать тест» на экране введения
  await page.getByTestId("next-btn").click(); // «Начать блок»
}

/** Ответ на текущее утверждение; если открыт экран блока — сначала запускаем блок */
async function answerCurrentStatement(page: import("@playwright/test").Page) {
  const option = page.getByTestId("answer-option").first();
  if ((await option.count()) === 0) {
    // межблочный экран: «Начать блок»
    await page.getByTestId("next-btn").click();
  }
  await page.getByTestId("answer-option").first().click();
  await page.getByTestId("next-btn").click();
}

/** Ответы «5» — высший балл, у которого есть переход на направления */
async function answerStatementsMax(page: import("@playwright/test").Page) {
  for (let i = 0; i < SCHOOL_STATEMENTS; i++) {
    const option = page.getByTestId("answer-option").first();
    if ((await option.count()) === 0) {
      await page.getByTestId("next-btn").click();
    }
    await page.getByTestId("answer-option").last().click();
    await page.getByTestId("next-btn").click();
  }
}

test("полный проход: блоки по очереди, задачи и экран результата", async ({
  page,
}) => {
  await startTest(page);

  // прогресс по утверждениям: 1 / 20
  await expect(page.getByTestId("progress-bar")).toContainText("1 / 20");

  // без ответа переход запрещён
  await expect(page.getByTestId("next-btn")).toBeDisabled();

  // ответ сохраняется при возврате назад
  const firstOption = page.getByTestId("answer-option").first();
  await firstOption.click();
  await expect(firstOption).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("next-btn").click();
  await page.getByTestId("back-btn").click();
  await expect(page.getByTestId("answer-option").first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.getByTestId("next-btn").click();
  for (let i = 1; i < SCHOOL_STATEMENTS; i++) {
    await answerCurrentStatement(page);
  }

  // после последнего блока — экран задач
  await expect(
    page.getByRole("heading", { name: /Короткая проверка по математике/ }),
  ).toBeVisible();

  // задачи можно пропустить — результат всё равно показывается
  await page.getByTestId("skip-tasks-btn").click();
  await expect(page.getByTestId("result-screen")).toBeVisible();
});

test("результат содержит блоки, профиль и переходы на направления", async ({
  page,
}) => {
  await startTest(page);
  await answerStatementsMax(page);
  await page.getByTestId("skip-tasks-btn").click();

  await expect(page.getByTestId("result-screen")).toContainText(
    "Результат по блокам",
  );
  await expect(page.getByTestId("result-ending")).toBeVisible();

  // переход на конкретную программу с экрана окончания
  await page
    .getByTestId("result-action")
    .filter({ hasText: "Экономика и бухгалтерский учёт" })
    .click();
  await expect(
    page.getByRole("heading", { name: /Экономика и бухгалтерский учёт/ }),
  ).toBeVisible();
});

/** Ответы «не знаю / когда как» — третий вариант шкалы */
async function answerStatementsNeutral(page: import("@playwright/test").Page) {
  for (let i = 0; i < SCHOOL_STATEMENTS; i++) {
    const option = page.getByTestId("answer-option");
    if ((await option.count()) === 0) {
      await page.getByTestId("next-btn").click();
    }
    await page.getByTestId("answer-option").nth(2).click();
    await page.getByTestId("next-btn").click();
  }
}

/**
 * Профиль бухгалтера (школьный банк, утверждения s1-1…s1-20 по порядку):
 * точность, правила, порядок и работа с документами — «5»,
 * общение, продажи и переговоры — «1», остальное — «3».
 */
const ACCOUNTANT_PROFILE = [
  3, 3, 3, 1, 3, 5, 5, 1, 5, 5, 1, 1, 3, 5, 1, 1, 1, 3, 5, 1,
];

/** Ответы по заданным значениям шкалы (значения 1…5) */
async function answerStatementsWith(
  page: import("@playwright/test").Page,
  values: number[],
) {
  for (let i = 0; i < values.length; i++) {
    const option = page.getByTestId("answer-option");
    if ((await option.count()) === 0) {
      await page.getByTestId("next-btn").click();
    }
    await page.getByTestId("answer-option").nth(values[i] - 1).click();
    await page.getByTestId("next-btn").click();
  }
}

test("одинаковые ответы не выдают уверенный результат", async ({ page }) => {
  await startTest(page);
  await answerStatementsNeutral(page);
  await page.getByTestId("skip-tasks-btn").click();

  await expect(page.getByTestId("result-screen")).toBeVisible();
  await expect(page.getByTestId("result-undetermined")).toContainText(
    "Определить одну профессию пока нельзя",
  );
  await expect(page.getByTestId("confidence-hint")).toBeVisible();
  // топ-3 остаётся доступным даже без определённого результата
  await expect(page.getByTestId("profession-top3")).toBeVisible();
  await expect(page.getByTestId("best-profession-link")).toHaveCount(0);
});

test("осмысленный профиль называет одну профессию и ведёт в её карточку", async ({
  page,
}) => {
  await startTest(page);
  await answerStatementsWith(page, ACCOUNTANT_PROFILE);
  await page.getByTestId("skip-tasks-btn").click();

  const link = page.getByTestId("best-profession-link");
  await expect(link).toBeVisible();
  await expect(page.getByText("Бухгалтер", { exact: true }).first()).toBeVisible();

  await link.click();
  await expect(
    page.getByRole("button", { name: "← В галерею профессий" }),
  ).toBeVisible();
});

test("прогресс сохраняется при перезагрузке страницы", async ({ page }) => {
  await startTest(page);
  for (let i = 0; i < 5; i++) {
    await page.getByTestId("answer-option").first().click();
    await page.getByTestId("next-btn").click();
  }
  await expect(page.getByTestId("progress-bar")).toContainText("6 / 20");

  await page.reload();
  await page.getByTestId("continue-in-browser").click();
  await page.getByTestId("test-card").first().click();
  await expect(page.getByTestId("progress-bar")).toContainText("6 / 20");
});

test("manifest is served", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.status()).toBe(200);
  const manifest = await res.json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.name).toContain("Твой выбор");
});
