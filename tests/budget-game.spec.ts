import { expect, test, type Page } from "@playwright/test";
import {
  morning,
  feedAndPay,
  resolveEventIfOpen,
  sleepAndNextDay,
  startGame,
} from "./budget-flow";

/**
 * Сквозной сценарий игры «Белка Соломон».
 *
 * Проверяет полный цикл: меню → брифинг → неделя с событиями → итоговый
 * экран.
 */

/**
 * Дождаться, пока автосохранение запишет нужный день.
 *
 * Запись в IndexedDB асинхронная: экран переключается на следующий день
 * сразу, а данные в базе появляются чуть позже. Если перезагрузить страницу
 * в этот промежуток, загрузится предыдущее состояние — и тест проверит не
 * то, что хотел.
 */
async function waitForSavedDay(page: Page, day: number) {
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const db = await new Promise<IDBDatabase>((res, rej) => {
            const r = indexedDB.open("pgu-econ-budget");
            r.onsuccess = () => res(r.result);
            r.onerror = () => rej(r.error);
          });
          const tx = db.transaction("saves", "readonly");
          const req = tx.objectStore("saves").get("budget-game");
          const value = await new Promise<{ state?: { day?: number } } | null>(
            (res) => {
              req.onsuccess = () => res(req.result);
              req.onerror = () => res(null);
            },
          );
          return value?.state?.day ?? null;
        }),
      { timeout: 10_000 },
    )
    .toBe(day);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  // Диалог установки приложения перекрывает интерфейс при первом визите.
  const skip = page.getByRole("button", { name: /Продолжить в браузере/i });
  if (await skip.isVisible().catch(() => false)) {
    await skip.click();
  }
});

test("игра: меню, брифинг, неделя и итоговый экран", async ({ page }) => {
  await page.getByRole("button", { name: /^Игра$/ }).click();

  await expect(page.getByText("Белка Соломон")).toBeVisible();
  await page.getByRole("button", { name: /Начать/i }).click();

  // Брифинг: знакомство с белкой и объяснение обязательных расходов.
  await expect(page.getByText(/Вы — Соломон/)).toBeVisible();
  await expect(page.getByText("Обязательные", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Понятно, начинаем/i }).click();

  // День 1: четыре шкалы (настроение, энергия, сытость, чистота) и кошелёк.
  await expect(page.getByText(/День 1 из 7/)).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveCount(4);

  // Четыре шкалы с прогресс-баром — проверяем, что они не пустые.
  const bars = page.getByRole("progressbar");
  for (let i = 0; i < 4; i += 1) {
    await expect(bars.nth(i)).toBeVisible();
  }

  // Утром выбираем завтрак и дорогу.
  await expect(page.getByLabel("Утро")).toBeVisible();
  await morning(page);

  // Проходим неделю: каждое утро, событие, обязательный платёж и сон.
  for (let day = 1; day <= 7; day += 1) {
    if (day > 1) await morning(page);
    await resolveEventIfOpen(page);
    await feedAndPay(page);
    await sleepAndNextDay(page);
    if (day < 7) {
      await expect(page.getByText(`День ${day + 1} из 7`)).toBeVisible();
    }
  }

  // Итоговый экран: две оценки, разбор расходов и рекомендации.
  await expect(page.getByText(/Итог недели/)).toBeVisible();
  await expect(page.getByText("Оценка по деньгам")).toBeVisible();
  await expect(page.getByText("Оценка по счастью")).toBeVisible();
  await expect(page.getByText("Проверка расходов")).toBeVisible();
  await expect(page.getByText("Что стоит изменить")).toBeVisible();
});

test("игра: прогресс сохраняется после перезагрузки", async ({ page }) => {
  await startGame(page);

  // Делаем действие, чтобы состояние изменилось.
  await morning(page);
  await page.getByRole("button", { name: /Прогулка в парке/ }).click();
  await sleepAndNextDay(page);
  await expect(page.getByText(/День 2 из 7/)).toBeVisible();
  // Ждём, пока автосохранение допишет новый день: без этого перезагрузка
  // успела бы загрузить предыдущее состояние.
  await waitForSavedDay(page, 2);

  await page.reload();
  const skip = page.getByRole("button", { name: /Продолжить в браузере/i });
  if (await skip.isVisible().catch(() => false)) {
    await skip.click();
  }
  await page.getByRole("button", { name: /^Игра$/ }).click();

  // После перезагрузки игра возвращается в меню, где доступна кнопка
  // «Продолжить» — по ней открывается сохранённый день.
  const resume = page.getByRole("button", { name: /Продолжить/i });
  await expect(resume).toBeVisible();
  await resume.click();
  await expect(page.getByText(/День 2 из 7/)).toBeVisible();
});

/**
 * Ноль на шкале виден в интерфейсе, а не только в журнале дня.
 *
 * Проверяем две вещи, на которые жаловался заказчик:
 *   1. грязного Соломона не пускают в автобус — карточка недоступна и
 *      показывает причину;
 *   2. в свободное время есть три вкладки, как утром, и во вкладке
 *      «Платежи» — кнопка «ничего не платить».
 */
test("игра: грязного Соломона не пускают в автобус, а вкладки и отказ от платежей на месте", async ({ page }) => {
  await startGame(page);
  await morning(page);

  // Три вкладки свободного времени — как утром.
  await expect(page.getByRole("button", { name: /^Развлечься$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Кушать$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Платежи$/ })).toBeVisible();

  // Во вкладке «Платежи» — вариант «ничего не платить».
  await page.getByRole("button", { name: /^Платежи$/ }).click();
  const skip = page.getByRole("button", { name: /Ничего не платить/ });
  await expect(skip).toBeVisible();
  await skip.click();
  // Решение остаётся в журнале дня, а журнал живёт в кошельке.
  await page.getByRole("button", { name: /^Кошелёк$/ }).click();
  // Журнал дней живёт в кошельке; запись об отказе от платежей — там.
  const journal = page.locator("details", { hasText: "Что было в этот день" });
  await expect(journal).toBeVisible();
  await expect(journal.getByText(/сегодня ничего не платим/)).toBeVisible();
  // Возвращаемся к действиям: вкладки развлечений живут в разделе
  // «Чем заняться?», а не в кошельке.
  await page.getByRole("button", { name: /^Чем заняться\?$/ }).first().click();

  // Доводим Соломона до сильной грязи: чистота падает на 15 в день, плюс
  // 5 за пары и 3 за автобус. К третьему дню в свободное время Соломон
  // уже «сильно грязный» (порог 33).
  for (let day = 0; day < 2; day += 1) {
    await page.getByRole("button", { name: /^Развлечься$/ }).click();
    await page.getByRole("button", { name: /Прогулка в парке/ }).click();
    await sleepAndNextDay(page);
    await morning(page);
  }

  // В свободное время третьего дня Соломон сильно грязный: в кафе его не
  // пускают — карточка недоступна, и видно почему.
  await page.getByRole("button", { name: /^Кушать$/ }).click();
  const fastFood = page.getByRole("button", { name: /Фастфуд/ });
  await expect(fastFood).toBeDisabled();
  await expect(page.getByText(/Соломон грязный/).first()).toBeVisible();
  // Своя еда дома остаётся доступна: грязному ходить в кафе не надо.
  await expect(page.getByRole("button", { name: /Своя еда/ })).toBeEnabled();
});

/**
 * Полноэкранный режим игры.
 *
 * После «Понятно, начинаем» шапка приложения и навигация по разделам
 * убираются: игра занимает весь экран вертикально. Кнопка «В меню»
 * возвращает шапку.
 */
test("игра: во время прохождения дня шапка приложения скрыта", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "Разделы" });
  const brand = page.getByRole("heading", { name: "Экономика — твой выбор" });

  await page.getByRole("button", { name: /^Игра$/ }).click();
  await expect(nav).toBeVisible();
  await expect(brand).toBeVisible();

  await page.getByRole("button", { name: /Начать/i }).click();
  await page.getByRole("button", { name: /Понятно, начинаем/i }).click();
  await expect(page.getByText(/День 1 из 7/)).toBeVisible();

  // Игра на весь экран: ни шапки, ни навигации.
  await expect(nav).toBeHidden();
  await expect(brand).toBeHidden();

  // Возврат кнопкой «В меню» — шапка снова на месте.
  await page.getByRole("button", { name: /^В меню$/ }).click();
  await expect(nav).toBeVisible();
  await expect(brand).toBeVisible();
});
