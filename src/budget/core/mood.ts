import { RULES, SCENARIOS } from "../data/scenario";
import type { GameState } from "./types";

/**
 * Шкалы: ежедневный спад, пары, скука, сон.
 *
 * Все расчёты шкал живут здесь, а не в интерфейсе. Повторяет
 * `scripts/balance_sim.py`.
 */

/**
 * Обрезать все шкалы в диапазон 0…100.
 *
 * Обрезка живёт в ядре, а не только при отрисовке (`ScalePanel`). Пока шкала
 * может уйти за потолок, итоги считаются от неверного значения, а игрок видит
 * одно число, а модель — другое. Это самый дорогой вид расхождения в
 * обучающей игре.
 */
export function clampScales(state: GameState): void {
  const scales = state.scales;
  scales.mood = Math.max(0, Math.min(100, scales.mood));
  scales.energy = Math.max(0, Math.min(100, scales.energy));
  scales.hunger = Math.max(0, Math.min(100, scales.hunger));
}

/** Добавить репутацию с учётом потолка: выше потолка она ничего не даёт. */
export function addRep(state: GameState, amount: number): void {
  state.rep = Math.max(0, Math.min(RULES.repCap, state.rep + amount));
}

/**
 * Ежедневный спад шкал и их взаимные связи.
 *
 * Порядок важен и повторяет эталон: сначала голод, потом скука, потом
 * штраф за голод и бонусы.
 *
 * Возвращает список причин изменения шкал — для обратной связи игроку.
 * Для учебной игры причинность важнее всего остального: без неё игрок
 * видит только сумму шкалы и не понимает, что его наказало.
 */
export function decay(state: GameState): string[] {
  const scenario = SCENARIOS[state.scenarioKey];
  const scales = state.scales;
  const notes: string[] = [];

  scales.hunger = Math.max(0, scales.hunger - scenario.hungerDecay);

  // Настроение общее: и скука, и брошенный Соломон бьют по нему.
  scales.mood -= RULES.boringDaily + RULES.petNeglectMood;
  notes.push(`настроение −${RULES.boringDaily}: скука`);
  notes.push(
    `настроение −${RULES.petNeglectMood}: Соломон скучает без ухода`,
  );
  if (scales.hunger === 0) {
    scales.mood -= RULES.hungerPenalty;
    notes.push(`настроение −${RULES.hungerPenalty}: голод`);
  }
  if (state.savings >= RULES.saveBonusAt) {
    scales.mood += RULES.saveBonus;
    notes.push(`настроение +${RULES.saveBonus}: подушка 4 000 ₽`);
  }

  clampScales(state);
  return notes;
}

/**
 * Множитель восстановления во сне.
 *
 * Сон восстанавливает силы полностью: шкалы чистоты в игре нет, и качество
 * сна ни от чего не зависит.
 */
export function sleepFactors(): { energy: number } {
  return { energy: 1 };
}

/**
 * Сон: возвращает энергию и сытость и немного поднимает настроение.
 *
 * Не чаще раза в день: сон даёт до 60 энергии бесплатно, а без ограничения
 * энергия становится неограниченным ресурсом и обходит все остальные лимиты
 * вместе с собой. Лимит — именно суточный счётчик, а не следствие энергии:
 * иначе «сон → энергия → снова сон» снова станет бесконечным циклом.
 *
 * Сон — обязательное условие конца дня: без него день не закрывается.
 */
export function sleep(state: GameState): string {
  if (state.sleepsToday >= RULES.sleepPerDay) {
    return "сон уже был сегодня";
  }
  state.sleepsToday += 1;
  const factors = sleepFactors();
  const energy = Math.round(RULES.sleepEnergy * factors.energy);
  // Сон не восстанавливает сытость — наоборот, опускает её.
  const hungerLoss = Math.min(state.scales.hunger, RULES.sleepHunger);
  state.scales.energy = Math.min(100, state.scales.energy + energy);
  state.scales.hunger = Math.max(0, state.scales.hunger - hungerLoss);
  state.scales.mood = Math.min(100, state.scales.mood + RULES.sleepMood);
  clampScales(state);
  const notes: string[] = [`сон: энергия +${energy}, сытость −${hungerLoss}`];
  state.dayNotes.push(...notes);
  return "сон";
}

/**
 * Пары: обязательный блок дня, который отнимает силы и сытость.
 *
 * Шесть часов лекций — это и голод, и усталость. Если этого не показывать,
 * игрок не понимает, куда делся день.
 */
export function classes(state: GameState): string[] {
  const notes: string[] = [];
  state.scales.energy = Math.max(
    0,
    state.scales.energy - RULES.classesEnergyCost,
  );
  state.scales.mood = Math.max(0, state.scales.mood - RULES.classesMoodCost);
  state.scales.hunger = Math.max(0, state.scales.hunger - RULES.classesHungerCost);
  notes.push(`энергия −${RULES.classesEnergyCost}: пары`);
  notes.push(`сытость −${RULES.classesHungerCost}: пары`);
  clampScales(state);
  return notes;
}
