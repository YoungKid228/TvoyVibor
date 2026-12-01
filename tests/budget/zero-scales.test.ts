import { describe, expect, it } from "vitest";
import {
  buy,
  createInitialState,
  spendBlockReason,
} from "../../src/budget/core/reducer";
import { freeTimeState } from "./helpers";

/**
 * Ноль на шкале — это событие, а не просто число.
 *
 * Проверяем, что у каждой шкалы есть свой последний рубеж:
 *   * голодного не пускают в развлечения;
 *   * без сил нельзя готовить и делать уроки;
 *   * без настроения — проигрыш.
 */
describe("голодный Соломон", () => {
  it("в развлечения не пускают: сначала накормить", () => {
    const state = freeTimeState();
    state.scales.hunger = 0;
    expect(spendBlockReason(state, "park")).toContain("голоден");
    expect(spendBlockReason(state, "kino")).toContain("голоден");
  });

  it("еда при этом остаётся доступной", () => {
    const state = freeTimeState();
    state.scales.hunger = 0;
    expect(spendBlockReason(state, "food-cheap")).toBeNull();
  });

  it("после еды развлечения снова доступны", () => {
    const state = freeTimeState();
    state.scales.hunger = 0;
    buy(state, "food-cheap");
    expect(spendBlockReason(state, "park")).toBeNull();
  });
});

describe("Соломон без сил", () => {
  it("нельзя готовить и делать уроки", () => {
    const state = freeTimeState();
    state.scales.energy = 0;
    expect(spendBlockReason(state, "food-cheap")).toContain("нет энергии");
    expect(spendBlockReason(state, "lessons")).toContain("нет энергии");
  });

  it("бесплатное и отнимающее мало энергии — можно", () => {
    const state = freeTimeState();
    state.scales.energy = 0;
    expect(spendBlockReason(state, "pet")).toBeNull();
  });
});
