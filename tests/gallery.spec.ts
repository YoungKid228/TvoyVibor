import { expect, test } from "@playwright/test";

test("gallery: search, program filter and profession card", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("continue-in-browser").click();

  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Галерея профессий" })
    .click();

  // все 10 карточек
  const cards = page.getByTestId("profession-card");
  await expect(cards).toHaveCount(10);

  // фильтр по программе
  await page
    .getByRole("group", { name: "Фильтр по программе подготовки" })
    .getByRole("button", { name: /Банковское дело/ })
    .click();
  await expect(cards).toHaveCount(1);

  // поиск по названию (сбросив фильтр)
  await page
    .getByRole("group", { name: "Фильтр по программе подготовки" })
    .getByRole("button", { name: "Все" })
    .click();
  await page.getByLabel("Поиск профессии по названию").fill("бухгалтер");
  await expect(cards).toHaveCount(1); // бухгалтер

  // пустой результат
  await page.getByLabel("Поиск профессии по названию").fill("космонавт");
  await expect(
    page.getByText("По вашему запросу профессий не найдено."),
  ).toBeVisible();

  // карточка открывает страницу профессии
  await page.getByLabel("Поиск профессии по названию").fill("");
  await cards.first().click();
  await expect(
    page.getByRole("button", { name: "← В галерею профессий" }),
  ).toBeVisible();
  await expect(
    page.getByText("Описание профессии", { exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("pending-section")).toHaveCount(0);
});

test("directions: programs, master profiles and related professions", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByTestId("continue-in-browser").click();

  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Направления подготовки/ специальности" })
    .click();
  const programCards = page.getByTestId("program-card");
  // 3 программы с одним профилем + 1 блок магистратуры с переключением
  await expect(programCards).toHaveCount(4);

  // сначала высшее образование, потом СПО
  await expect(programCards.first()).toContainText("38.03.01");
  await expect(programCards.nth(1)).toContainText("38.04.01");
  await expect(programCards.nth(2)).toContainText("38.02.07");
  await expect(programCards.nth(3)).toContainText("38.02.01");

  // в карточках направлений нет мест, стоимости и проходных баллов
  await expect(page.getByText(/бюджетных мест/i)).toHaveCount(0);
  await expect(page.getByText(/платных мест/i)).toHaveCount(0);
  await expect(page.getByText(/стоимость/i)).toHaveCount(0);
  await expect(page.getByText(/проходной балл/i)).toHaveCount(0);

  // карточка направления (Банковское дело): факты со страницы ПГУ + данные из ООП и учебного плана
  await programCards.filter({ hasText: "Банковское дело" }).first().click();
  await expect(page.getByText("Варианты поступления")).toBeVisible();
  await expect(page.getByText("Срок обучения: 1 год 10 месяцев")).toBeVisible();
  await expect(page.getByText("Срок обучения: 3 года 10 месяцев")).toBeVisible();
  // СПО: поступление без ЕГЭ
  await expect(page.getByText("Поступление без ЕГЭ.")).toBeVisible();
  // блок «О программе» убран — программа описана на сайте ПГУ
  await expect(page.getByText("О программе")).toHaveCount(0);
  await expect(page.getByText("Что я буду изучать?")).toBeVisible();
  await expect(page.getByText("Карьерные перспективы")).toBeVisible();
  await expect(page.getByTestId("pending-section")).toHaveCount(0);
  const related = page.getByTestId("related-profession-link");
  expect(await related.count()).toBeGreaterThan(0);

  // связанная профессия открывает карточку галереи
  await related.first().click();
  await expect(
    page.getByRole("button", { name: "← В галерею профессий" }),
  ).toBeVisible();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Направления подготовки/ специальности" })
    .click();

  // магистратура: один блок с переключением профилей
  await page
    .getByTestId("program-card")
    .filter({ hasText: "Электронная коммерция" })
    .getByTestId("directions-profile-switch")
    .filter({ hasText: "Электронная коммерция" })
    .click();
  await page
    .getByTestId("program-card")
    .filter({ hasText: "Электронная коммерция" })
    .getByTestId("directions-open-program")
    .click();
  await expect(page.getByText("Направленности магистратуры")).toBeVisible();
  await expect(page.getByTestId("profile-name")).toHaveCount(1);
  await expect(
    page.getByTestId("profile-name").filter({ hasText: "Электронная коммерция" }),
  ).toBeVisible();
  await expect(
    page.getByText("Никаких скучных экзаменов! Вместо них ты создашь свое digital-портфолио."),
  ).toBeVisible();
  // форма и срок — в вариантах поступления, а не отдельной строкой
  await expect(
    page.getByRole("heading", { name: "Варианты поступления" }),
  ).toBeVisible();
  await expect(page.getByText("Срок обучения: 2 года", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Направления: Электронная коммерция, Аналитическая экономика"),
  ).toBeVisible();
  // ЭБиУР — только заочно: это видно в вариантах поступления
  await expect(
    page.getByText("Направления: Экономическая безопасность, анализ и управление рисками"),
  ).toBeVisible();

  // переключение направленности магистратуры
  await page
    .getByTestId("profile-switch")
    .filter({ hasText: "Аналитическая экономика" })
    .click();
  await expect(
    page.getByTestId("profile-name").filter({ hasText: "Аналитическая экономика" }),
  ).toBeVisible();

  // заочная направленность — тоже без отдельной строки формы и срока
  await page
    .getByTestId("profile-switch")
    .filter({ hasText: "Экономическая безопасность" })
    .click();
  await expect(
    page.getByTestId("profile-name").filter({ hasText: "Экономическая безопасность" }),
  ).toBeVisible();
  await expect(page.getByText("Форма обучения: заочная", { exact: true })).toHaveCount(0);

  // официальный источник программы
  await expect(
    page.getByRole("link", { name: "Открыть на сайте ПГУ им. Шолом-Алейхема" }),
  ).toHaveCount(1);
});
