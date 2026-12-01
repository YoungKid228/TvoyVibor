import type {
  BlockProfile,
  OrientationTest,
  ResultBand,
  ScaleValue,
  TaskVerdict,
} from "../types/orientation";

/** Сумма баллов по одному блоку */
export type BlockScore = {
  blockId: string;
  title: string;
  /** Сумма ответов по блоку */
  sum: number;
  /** Минимально возможная сумма: по 1 баллу за утверждение */
  min: number;
  /** Максимально возможная сумма: по 5 баллов за утверждение */
  max: number;
  /** Процент соответствия: (сумма − min) ÷ (max − min) × 100 */
  percent: number;
  /** Сколько утверждений блока пропущено */
  skipped: number;
};

export type OrientationResult = {
  blockScores: BlockScore[];
  /** Сумма по всем блокам */
  total: number;
  totalMin: number;
  totalMax: number;
  /** Процент соответствия по всему тесту */
  percent: number;
  /** Диапазон итогового балла */
  band: ResultBand;
  /** Профиль по блокам — первое подходящее условие */
  profile: BlockProfile | null;
  /** Верных задач из блока с вариантами ответа; null — блок не проходили */
  taskCorrect: number | null;
  /** Вывод по задачам */
  taskVerdict: TaskVerdict | null;
};

function isScaleValue(value: unknown): value is ScaleValue {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
  );
}

/**
 * Процент по шкале 1…5: минимальная сумма — по 1 баллу за пункт,
 * максимальная — по 5. Формула совпадает с методикой документа:
 * (сумма − число пунктов) ÷ (4 × число пунктов) × 100.
 */
export function percentFromSum(sum: number, count: number): number {
  if (count === 0) return 0;
  return Math.round(((sum - count) / (4 * count)) * 100);
}

/** Суммы по блокам. Пропущенные утверждения не искажают сумму, но считаются отдельно. */
export function scoreBlocks(
  test: OrientationTest,
  answers: Record<string, number | null>,
): BlockScore[] {
  return test.blocks.map((block) => {
    let sum = 0;
    let skipped = 0;
    for (const statement of block.statements) {
      const answer = answers[statement.id];
      if (isScaleValue(answer)) sum += answer;
      else skipped += 1;
    }
    const min = block.statements.length;
    const max = block.statements.length * 5;
    return {
      blockId: block.id,
      title: block.title,
      sum,
      min,
      max,
      percent: percentFromSum(sum, block.statements.length),
      skipped,
    };
  });
}

/** Диапазон итогового балла: первая полоса, в которую попадает сумма */
export function findBand(
  test: OrientationTest,
  total: number,
): ResultBand {
  const band = test.resultBands.find(
    (b) => total >= b.min && total <= b.max,
  );
  if (band) return band;
  // Защита от «дыры» в диапазонах: берём ближайший по краю.
  return test.resultBands.reduce((closest, current) =>
    Math.abs(current.min - total) < Math.abs(closest.min - total)
      ? current
      : closest,
  );
}

/** Профиль по блокам: первое условие, под которое подходит результат */
export function findBlockProfile(
  test: OrientationTest,
  blockScores: BlockScore[],
): BlockProfile | null {
  const percentByBlock = new Map(
    blockScores.map((b) => [b.blockId, b.percent]),
  );
  for (const profile of test.blockProfiles) {
    const matched = profile.condition.all.every((condition) => {
      const percent = percentByBlock.get(condition.block);
      if (percent == null) return false;
      if (condition.gte != null && percent < condition.gte) return false;
      if (condition.lt != null && percent >= condition.lt) return false;
      return true;
    });
    if (matched) return profile;
  }
  return null;
}

/** Вывод по задачам с вариантами ответа */
export function findTaskVerdict(
  test: OrientationTest,
  correct: number,
): TaskVerdict | null {
  return (
    test.taskVerdicts.find((v) => correct >= v.min && correct <= v.max) ?? null
  );
}

/**
 * Полный подсчёт теста.
 *
 * Методика: пересчёта нет — все утверждения прямые, ответ сразу идёт в сумму.
 * `taskAnswers` — выбранные индексы вариантов по id задачи; если блок задач
 * не проходили, taskCorrect и taskVerdict равны null.
 */
export function scoreOrientationTest(
  test: OrientationTest,
  answers: Record<string, number | null>,
  taskAnswers: Record<string, number> | null,
): OrientationResult {
  const blockScores = scoreBlocks(test, answers);
  const total = blockScores.reduce((sum, b) => sum + b.sum, 0);
  const totalMin = blockScores.reduce((sum, b) => sum + b.min, 0);
  const totalMax = blockScores.reduce((sum, b) => sum + b.max, 0);

  let taskCorrect: number | null = null;
  if (taskAnswers) {
    taskCorrect = test.tasks.items.filter(
      (item) => taskAnswers[item.id] === item.answerIndex,
    ).length;
  }

  return {
    blockScores,
    total,
    totalMin,
    totalMax,
    percent: percentFromSum(total, totalMin),
    band: findBand(test, total),
    profile: findBlockProfile(test, blockScores),
    taskCorrect,
    taskVerdict:
      taskCorrect == null ? null : findTaskVerdict(test, taskCorrect),
  };
}
