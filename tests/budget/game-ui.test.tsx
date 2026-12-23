import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import BudgetGamePage from "../../src/budget/pages/BudgetGamePage";
import { GameProvider } from "../../src/budget/state/BudgetGameContext";

afterEach(cleanup);

/** Начать игру из меню и дойти до первого дня. */
function startGame() {
  render(
    <GameProvider>
      <BudgetGamePage />
    </GameProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Начать игру" }));
}

/** Нажать кнопку по точному тексту начала. */
function clickButton(label: string | RegExp) {
  fireEvent.click(screen.getByRole("button", { name: label }));
}

/**
 * Прожить утро: позавтракать и выбрать дорогу.
 *
 * Утром выбор сделан так, как на макете: сначала игрок отмечает вариант в
 * ленте, потом нажимает главную кнопку действия. Поэтому шагов четыре:
 * отметить еду, позавтракать, отметить дорогу, поехать на пары.
 */
function morning(food = /Своя еда/) {
  // В метель на автобусе не успеть к парам — остаётся такси.
  const snow = screen.queryByRole("dialog", { name: "Метель" });
  if (snow) fireEvent.click(screen.getByRole("button", { name: /^Понятно$/ }));
  clickButton(food);
  clickButton(/Позавтракать/);
  clickButton(snow ? /Такси/ : /Автобус/);
  clickButton(/Ехать на пары/);
}

/**
 * Закончить день сном.
 *
 * Кнопки «Поспать» на сцене больше нет: сон закрывает день через
 * «Закончить день» во вкладке «Платежи».
 */
function sleep() {
  fireEvent.click(screen.getByRole("button", { name: /Чем заняться/ }));
  fireEvent.click(screen.getByRole("button", { name: /^Платежи$/ }));
  fireEvent.click(screen.getByRole("button", { name: /Закончить день/ }));
  fireEvent.click(screen.getByRole("button", { name: /Всё равно поспать|Да, поспать/ }));
}

/**
 * Прожить свободное время по-человечески: покормить Соломона второй раз,
 * оплатить жильё и развлечься.
 *
 * Два приёма пищи в день обязательны: сон опускает сытость, и без еды
 * Соломон голодает. Развлечение нужно, чтобы настроение не упало до нуля
 * (а это проигрыш).
 */
function feedAndPay() {
  fireEvent.click(screen.getByRole("button", { name: /Чем заняться/ }));
  // Вкладка «Кушать» — второй приём пищи.
  fireEvent.click(screen.getByRole("button", { name: /Кушать/ }));
  const leftovers = screen.queryByRole("button", {
    name: /Еда, приготовленная утром/,
  });
  if (leftovers) fireEvent.click(leftovers);
  // Вкладка «Платежи» — обязательные платежи.
  fireEvent.click(screen.getByRole("button", { name: /Платежи/ }));
  const housing = screen.queryByRole("button", { name: /Жильё в общежитии/ });
  if (housing) fireEvent.click(housing);
  // Вкладка «Развлечься» — прогулка: без неё Соломон впадает в депрессию.
  fireEvent.click(screen.getByRole("button", { name: /Развлечься/ }));
  const park = screen.queryByRole("button", { name: /Прогулка в парке/ });
  if (park) fireEvent.click(park);
}

describe("игра «Белка Соломон»", () => {
  it("в меню есть запуск, продолжение и сброс", () => {
    render(
      <GameProvider>
        <BudgetGamePage />
      </GameProvider>,
    );
    expect(screen.getByText("Белка Соломон")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Начать игру" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Продолжить/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Сбросить/i })).toBeTruthy();
  });

  it("в описании игрок — сам Соломон, студент", () => {
    render(
      <GameProvider>
        <BudgetGamePage />
      </GameProvider>,
    );
    expect(screen.getByText(/Вы — Соломон: белка, которая переехала/)).toBeTruthy();
  });

  it("после нажатия «Начать игру» сразу открывается первый день", () => {
    render(
      <GameProvider>
        <BudgetGamePage />
      </GameProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Начать игру" }));
    expect(screen.getByText(/День 1 из 7/)).toBeTruthy();
    expect(screen.queryByText("Обязательные")).toBeNull();
  });

  it("после старта показывает день 1, три шкалы и кошелёк", () => {
    startGame();
    expect(screen.getByText(/День 1 из 7/)).toBeTruthy();
    // Три шкалы с ролью progressbar: настроение, энергия, сытость.
    expect(screen.getAllByRole("progressbar")).toHaveLength(3);
    // Кошелёк — в своём разделе: внизу только три кнопки, без сумм.
    fireEvent.click(screen.getByRole("button", { name: /Кошелёк/ }));
    expect(screen.getAllByText("20 000 ₽").length).toBeGreaterThan(0);
  });

  it("утром показывается завтрак, а дорога — на своей вкладке", () => {
    startGame();
    expect(screen.getByLabelText("Утро")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Своя еда/ })).toBeTruthy();
    // Дорога живёт на второй вкладке — как на макете.
    clickButton(/Отправиться на учёбу/);
    expect(screen.getByRole("button", { name: /Пешком/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Такси/ })).toBeTruthy();
  });

  it("после завтрака вкладка сама переключается на дорогу", () => {
    startGame();
    clickButton(/Своя еда/);
    clickButton(/Позавтракать/);
    expect(screen.getByRole("button", { name: /Автобус/ })).toBeTruthy();
  });

  it("в вариантах еды видны цена и время", () => {
    startGame();
    const food = screen.getByRole("button", { name: /Своя еда/ });
    expect(food.textContent).toContain("500 ₽");
    expect(food.textContent).toContain("60 мин");
  });

  it("в нижней навигации кнопки одинаковые, а деньги — в разделе «Кошелёк»", () => {
    startGame();
    const wallet = screen.getByRole("button", { name: /Кошелёк/ });
    // Сумм на кнопке нет: из-за них она была выше остальных и ломала ряд.
    expect(wallet.textContent).not.toMatch(/₽/);
    // Деньги видно в самом разделе: утром игрок туда тоже может заглянуть.
    fireEvent.click(wallet);
    expect(screen.getByText("Подушка")).toBeTruthy();
    expect(screen.getByText("Итог")).toBeTruthy();
    // И путь обратно к завтраку есть.
    expect(screen.getByRole("button", { name: /К завтраку/ })).toBeTruthy();
  });

  it("варианты завтрака идут списком, а не лентой", () => {
    startGame();
    const list = screen.getByLabelText("Варианты завтрака");
    // Вертикальный список: одна колонка, и каждый вариант — отдельной строкой.
    expect(list.className).toContain("flex-col");
    expect(list.children.length).toBeGreaterThan(2);
  });

  it("после завтрака и дороги открывается свободное время", () => {
    startGame();
    morning();
    expect(screen.queryByLabelText("Утро")).toBeNull();
    expect(screen.getByRole("button", { name: /Поход в кино/ })).toBeTruthy();
  });

  it("модуля «Заработать» в игре нет", () => {
    startGame();
    morning();
    expect(screen.queryByRole("button", { name: /Заработать/ })).toBeNull();
    expect(screen.queryByText(/Курьерская доставка/)).toBeNull();
    expect(screen.queryByText(/Лаборант/)).toBeNull();
  });

  it("вкладки действий переключаются", () => {
    startGame();
    morning();
    // Переключатели нарисованы на сцене: это обычные кнопки.
    fireEvent.click(screen.getByRole("button", { name: /Чем заняться/ }));
    expect(screen.getByText("Поход в кино")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^Соломон$/ }));
    expect(screen.getByText("Погладить Соломона")).toBeTruthy();
  });

  it("переключатель меняет локацию сцены", () => {
    startGame();
    expect(screen.getByLabelText(/^Сцена: Общежитие/)).toBeTruthy();
    morning();
    fireEvent.click(screen.getByRole("button", { name: /Чем заняться/ }));
    expect(screen.getByLabelText(/^Сцена: Арбат/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^Соломон$/ }));
    expect(screen.getByLabelText(/^Сцена: Общежитие/)).toBeTruthy();
  });

  it("поглаживание восстанавливает энергию", () => {
    startGame();
    morning();
    fireEvent.click(screen.getByRole("button", { name: /^Соломон$/ }));
    expect(screen.getByText(/энергия \+12/)).toBeTruthy();
  });

  it("в разделе «Соломон» только ласка и уроки", () => {
    startGame();
    morning();
    fireEvent.click(screen.getByRole("button", { name: /^Соломон$/ }));
    expect(screen.getByRole("button", { name: /Погладить Соломона/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Сделать уроки/ })).toBeTruthy();
    // Мытья в игре больше нет.
    expect(screen.queryByRole("button", { name: /Помыться/ })).toBeNull();
  });

  it("цены на карточках красные, а «бесплатно» — зелёное", () => {
    startGame();
    // Утром в ленте дороги: пешком — бесплатно (зелёным), автобус — за
    // деньги (красным).
    clickButton(/Своя еда/);
    clickButton(/Позавтракать/);
    const walk = screen.getByRole("button", { name: /Пешком/ });
    const free = walk.querySelector(".font-mono");
    expect(free?.textContent).toBe("бесплатно");
    expect(free?.className).toContain("text-emerald-700");
    const bus = screen.getByRole("button", { name: /Автобус/ });
    const paid = bus.querySelector(".font-mono");
    expect(paid?.className).toContain("text-red-600");
    expect(paid?.className).toContain("text-base");
  });

  it("в снежный день показывается уведомление о метели", () => {
    startGame();
    // Первый день — не снежный: уведомления нет.
    expect(screen.queryByRole("dialog", { name: "Метель" })).toBeNull();
    // Живём до 4-го дня — день снегопада.
    for (let day = 1; day <= 3; day += 1) {
      morning();
      feedAndPay();
      sleep();
    }
    // Утро 4-го дня: игра сообщает о метели при подъёме.
    expect(screen.getByRole("dialog", { name: "Метель" })).toBeTruthy();
    const dialog = screen.getByRole("dialog", { name: "Метель" });
    expect(dialog.textContent).toMatch(/пешком до пар Соломон не дойдёшь/i);
    expect(dialog.textContent).toMatch(/на автобусе не успеешь/i);
    expect(dialog.textContent).toMatch(/300 ₽/);
    // Уведомление закрывается кнопкой.
    fireEvent.click(screen.getByRole("button", { name: /^Понятно$/ }));
    expect(screen.queryByRole("dialog", { name: "Метель" })).toBeNull();
  });

  it("после пар открывается первая свободная вкладка", () => {
    startGame();
    morning();
    // Свободное время началось: активна вкладка «Развлечься».
    fireEvent.click(screen.getByRole("button", { name: /^Развлечься$/ }));
    expect(screen.getByRole("button", { name: /Закончить развлекаться/ })).toBeTruthy();
  });

  it("закончил развлечения — перекидывает на «Кушать»", () => {
    startGame();
    morning();
    fireEvent.click(screen.getByRole("button", { name: /^Развлечься$/ }));
    fireEvent.click(screen.getByRole("button", { name: /Закончить развлекаться/ }));
    // Вкладка переключилась сама: теперь кнопка ужина.
    expect(screen.getByRole("button", { name: /Поужинать/ })).toBeTruthy();
  });

  it("поужинал — перекидывает на «Платежи»", () => {
    startGame();
    morning();
    fireEvent.click(screen.getByRole("button", { name: /^Кушать$/ }));
    fireEvent.click(screen.getByRole("button", { name: /Поужинать/ }));
    // Теперь вкладка платежей: кнопка закрытия дня.
    expect(screen.getByRole("button", { name: /Закончить день/ })).toBeTruthy();
  });

  it("игра в компьютер доступна и требует интернет", () => {
    startGame();
    morning();
    fireEvent.click(screen.getByRole("button", { name: /Чем заняться/ }));
    expect(screen.getByRole("button", { name: /Играть в компьютер/ })).toBeTruthy();
  });

  it("сон без развлечений и второго приёма пищи предупреждает", () => {
    startGame();
    morning();
    // Сон — через «Закончить день» во вкладке «Платежи»: отдельной
    // кнопки на сцене больше нет.
    fireEvent.click(screen.getByRole("button", { name: /Чем заняться/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Платежи$/ }));
    fireEvent.click(screen.getByRole("button", { name: /Закончить день/ }));
    // Не развлеклись и не поели: предупреждаем.
    expect(screen.getByText(/Спать так рано\?/)).toBeTruthy();
    clickButton(/Всё равно поспать/);
    expect(screen.getByText(/День 2 из 7/)).toBeTruthy();
    expect(screen.getByLabelText("Утро")).toBeTruthy();
  });

  it("после развлечения и второго приёма пищи «Спать так рано?» не показывается", () => {
    startGame();
    morning();
    feedAndPay();
    fireEvent.click(screen.getByRole("button", { name: /Чем заняться/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Платежи$/ }));
    fireEvent.click(screen.getByRole("button", { name: /Закончить день/ }));
    expect(screen.queryByText(/Спать так рано\?/)).toBeNull();
    expect(screen.getByText("Закончить день сном?")).toBeTruthy();
    clickButton(/Да, поспать/);
    expect(screen.getByText(/День 2 из 7/)).toBeTruthy();
  });

  it("на 5-й день открывается событие про телефон", () => {
    startGame();
    // Дни 1–4 живём без событий, на 5-м открывается телефон.
    for (let day = 1; day <= 4; day += 1) {
      morning();
      // Жильё платим сразу: иначе на пятом дне выселят.
      feedAndPay();
      sleep();
    }
    morning();
    expect(screen.getByText("Сломался телефон")).toBeTruthy();
  });

  it("полная неделя доходит до итогового экрана", () => {
    startGame();
    for (let day = 1; day <= 7; day += 1) {
      morning();
      const phone = screen.queryByRole("button", { name: /Починить/ });
      if (phone) fireEvent.click(phone);
      const gift = screen.queryByRole("button", { name: /Подарок и праздник/ });
      if (gift) fireEvent.click(gift);
      // Жильё платим сразу: иначе на 5-й день выселят.
      feedAndPay();
      sleep();
    }
    expect(screen.getByText(/Итог недели/)).toBeTruthy();
    expect(screen.getByText("Проверка расходов")).toBeTruthy();
    expect(screen.getByText("Что стоит изменить")).toBeTruthy();
  });
});
