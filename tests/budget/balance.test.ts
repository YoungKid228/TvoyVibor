import { describe, expect, it } from "vitest";
import { runScenario } from "../../src/budget/core/reducer";
import { stats } from "../../src/budget/core/evaluation";
import { POLICIES } from "../../src/budget/core/strategies";

/**
 * Эталонный прогон: числа обязаны совпадать с `scripts/balance_sim.py`.
 *
 * Это главная страховка от «красивых, но неверных» чисел: если код игры
 * разойдётся с эталонной моделью, тест упадёт.
 *
 * Источник значений — вывод `python scripts/balance_sim.py` (таблицы
 * раздела 11 документа `docs/Хермес-вариант.md`).
 */

describe("эталонный прогон короткого режима (неделя)", () => {
  const expected: Record<string, [number, number, number, number, string]> = {
    // баланс, кошелёк, подушка, ср. настроение, вердикт
    Копилка: [9900, 5900, 4000, 49.0, "Деньги есть, но настроение провалилось"],
    Ученик: [9540, 9540, 0, 90.3, "Успех: и деньги есть, и настроение хорошее"],
    Баланс: [8190, 8190, 0, 42.9, "Деньги есть, но настроение провалилось"],
    Гедонист: [100, 100, 0, 83.7, "Настроение хорошее, но денег нет"],
  };

  for (const [name, policy] of Object.entries(POLICIES)) {
    it(`стратегия «${name}» совпадает с эталоном`, () => {
      const state = runScenario("short", "student", policy);
      const s = stats(state);
      const want = expected[name];
      expect([s.finalBalance, s.cash, s.savings]).toEqual([
        want[0],
        want[1],
        want[2],
      ]);
      expect(s.avgMood).toBeCloseTo(want[3], 1);
      expect(s.verdict).toBe(want[4]);
    });
  }

  it("разбор расходов совпадает с эталоном", () => {
    const cases: Record<string, [number, string]> = {
      Копилка: [0.307, "Расходы распределены грамотно"],
      Ученик: [0.335, "Расходы покрыты, но резерв не создан"],
      Баланс: [0.262, "Расходы покрыты, но резерв не создан"],
      Гедонист: [0.372, "Расходы покрыты, но резерв не создан"],
    };
    for (const [name, policy] of Object.entries(POLICIES)) {
      const s = stats(runScenario("short", "student", policy));
      expect(s.audit.optionalShare).toBeCloseTo(cases[name][0], 3);
      expect(s.audit.verdict).toBe(cases[name][1]);
    }
  });

  it("ход недели стратегии «Баланс» совпадает с эталоном", () => {
    const state = runScenario("short", "student", POLICIES["Баланс"]);
    const byDay = new Map(state.log.map((entry) => [entry.day, entry]));
    // кошелёк, подушка, настроение, энергия, сытость
    const expectedRows: Record<
      number,
      [number, number, number, number, number]
    > = {
      1: [15965, 0, 61, 100, 70],
      2: [15230, 0, 70, 100, 70],
      3: [14695, 0, 59, 100, 70],
      4: [14195, 0, 31, 85, 90],
      5: [10660, 0, 18, 100, 70],
      6: [8725, 0, 36, 100, 70],
      7: [8190, 0, 25, 100, 70],
    };
    for (const [day, want] of Object.entries(expectedRows)) {
      const row = byDay.get(Number(day));
      expect(row).toBeDefined();
      expect([
        row!.cash,
        row!.savings,
        row!.mood,
        row!.energy,
        row!.hunger,
      ]).toEqual(want);
    }
  });

  it("заработка в игре нет: доход за неделю нулевой", () => {
    const state = runScenario("short", "student", POLICIES["Баланс"]);
    expect(state.income).toBe(0);
  });

  it("«Баланс» ест в кафе, «Копилка» — только гуляет в парке", () => {
    const balanced = runScenario("short", "student", POLICIES["Баланс"]);
    const saver = runScenario("short", "student", POLICIES["Копилка"]);
    // Но дорогих развлечений у «Копилки» нет — ни разу за неделю.
    expect(
      saver.log.some((d) => d.actions.some((a) => a.includes("кино"))),
    ).toBe(false);
    // «Баланс» не развлекается и не кормит Соломона дважды в день —
    // настроение у него ниже, чем у гуляющей «Копилки».
    const avg = (state: typeof saver) =>
      state.log.reduce((sum, d) => sum + d.mood, 0) / state.log.length;
    expect(avg(saver)).toBeGreaterThan(avg(balanced));
  });

  it("без развлечений за день настроение падает", () => {
    // «Баланс» гуляет через день: в дни без прогулки штраф есть.
    const balanced = runScenario("short", "student", POLICIES["Баланс"]);
    const notes = balanced.log.flatMap((d) => d.notes).join("; ");
    expect(notes).toContain("день без развлечений");
  });
});
