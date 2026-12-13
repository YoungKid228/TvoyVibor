import blueprintData from "../data/testBlueprint.json";
import professionsData from "../data/professions.json";
import type {
  BlockProfile,
  OrientationTest,
  ResultBand,
  ScaleValue,
  TaskVerdict,
} from "../types/orientation";

/** Признаки (ключи матрицы весов) */
export const TRAITS = blueprintData.traits as string[];

/** Матрица весов: профессия → признак → вес от −3 до +3 */
const MATRIX = blueprintData.matrix as Record<string, Record<string, number>>;

/** Профессии в порядке `professions.json` — он же порядок при равных процентах */
const PROFESSIONS = professionsData as { id: string; title: string }[];

/** id всех профессий в порядке `professions.json` */
export const PROFESSION_IDS: string[] = PROFESSIONS.map((p) => p.id);

/** Вес профессии по утверждению: признак утверждения → строка матрицы */
export function weightFor(trait: string | undefined, professionId: string): number {
  if (!trait) return 0;
  const row = MATRIX[professionId];
  if (!row) return 0;
  return row[trait] ?? 0;
}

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
 * Результат по одной профессии: сумма баллов и процент совпадения.
 *
 * points = w × (ответ − 3), процент считается от достижимого минимума
 * до достижимого максимума по тем же утверждениям.
 */
export type ScoredProfession = {
  id: string;
  title: string;
  /** Сумма баллов */
  raw: number;
  /** Достижимый минимум (ответы «1») */
  min: number;
  /** Достижимый максимум (ответы «5») */
  max: number;
  /** Процент совпадения: 0% — совсем не совпадает, 100% — полностью */
  percent: number;
};

/**
 * Подсчёт профессий по ответам.
 *
 * Формула: `points = w × (answer − 3)`. Пропущенные утверждения исключаются
 * из `raw`, `min` и `max`, поэтому процент корректен при неполном прохождении.
 * Сортировка стабильная: при равном проценте сохраняется порядок
 * `professions.json`.
 */
export function scoreProfessions(
  test: OrientationTest,
  answers: Record<string, number | null>,
): ScoredProfession[] {
  const statements = test.blocks.flatMap((block) => block.statements);
  const scored = PROFESSIONS.map((profession) => {
    let raw = 0;
    let min = 0;
    let max = 0;
    for (const statement of statements) {
      const answer = answers[statement.id];
      if (!isScaleValue(answer)) continue;
      const w = weightFor(statement.trait, profession.id);
      raw += w * (answer - 3);
      min += -2 * Math.abs(w);
      max += 2 * Math.abs(w);
    }
    const percent =
      max === min ? 0 : Math.round(((raw - min) / (max - min)) * 100);
    return {
      id: profession.id,
      title: profession.title,
      raw,
      min,
      max,
      percent,
    };
  });
  return scored.sort((a, b) => b.percent - a.percent);
}

/**
 * Почему результат нельзя назвать определённым.
 *
 * - `incomplete` — отвечено меньше 60% утверждений;
 * - `straightline` — ответы одинаковые или почти одинаковые (≥ 80% одного значения);
 * - `neutral` — лучшая профессия не набрала 55%: ответы ничего не различают;
 * - `close` — две первые профессии почти равны (разница меньше 4 процентных пунктов).
 */
export type ResultConfidenceReason =
  | "incomplete"
  | "straightline"
  | "neutral"
  | "close";

export type ResultConfidence = {
  /** Можно ли называть результат определённым */
  determined: boolean;
  /** Причина неопределённости; при `determined` — null */
  reason: ResultConfidenceReason | null;
  /** Разница процентов лучшей и второй профессии; при одной профессии 0 */
  margin: number;
};

/** Порог отвеченных утверждений для определённого результата */
const ANSWERED_THRESHOLD = 0.6;
/** Порог процента лучшей профессии: ниже — ответы ничего не различают */
const NEUTRAL_PERCENT = 55;
/**
 * Минимальный отрыв лучшей профессии от второй.
 *
 * Чем больше утверждений в банке, тем ближе проценты разных профессий:
 * разница сжимается примерно как 20/n. Порог масштабируется так же, иначе
 * в большом банке осмысленный профиль всё время читался бы как «close».
 *
 * База — 2 процентных пункта: это примерно один-два ответа. Замеры на
 * реальных стилях ответов показали, что при пороге 4 процентных пунктов
 * сообщение «определить одну профессию пока нельзя» появлялось почти
 * всегда: типичный отрыв топ-1 от топ-2 — 1–3 пункта, а отрыв всегда
 * проходил у профиля-цели (100% случаев), то есть строгий порог не
 * защищал от ошибок, а просто прятал верный результат.
 */
const MIN_MARGIN_BASE = 2;
const MIN_MARGIN_REFERENCE_QUESTIONS = 20;
/** Доля одного значения ответа, выше которой ответы считаются «прямой линией» */
const STRAIGHTLINE_SHARE = 0.8;

/**
 * Определяет, можно ли по ответам назвать одну профессию.
 *
 * Подсчёт баллов не меняется — правило только отделяет осмысленный результат
 * от артефакта: одинаковые ответы дают одинаковые проценты у всех профессий,
 * и по ним нельзя сказать, что какая-то профессия подходит.
 */
export function getResultConfidence(
  scored: ScoredProfession[],
  answers: Record<string, number | null>,
  totalQuestions: number,
): ResultConfidence {
  const values: number[] = [];
  for (const value of Object.values(answers)) {
    if (isScaleValue(value)) values.push(value);
  }
  const answered = values.length;
  const best = scored[0];
  const second = scored[1];
  const margin = best && second ? best.percent - second.percent : 0;

  if (totalQuestions > 0 && answered / totalQuestions < ANSWERED_THRESHOLD) {
    return { determined: false, reason: "incomplete", margin };
  }

  if (answered > 0) {
    const counts = new Map<number, number>();
    for (const value of values) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    // Значение 3 — это «не знаю / когда как»: одинаковые тройки не несут
    // сигнала, поэтому прямой линией считаем только повтор одного значения,
    // отличного от 3.
    const shares = [...counts.entries()]
      .filter(([value]) => value !== 3)
      .map(([, count]) => count / answered);
    const maxShare = shares.length ? Math.max(...shares) : 0;
    if (maxShare >= STRAIGHTLINE_SHARE) {
      return { determined: false, reason: "straightline", margin };
    }
  }

  if (!best || best.percent < NEUTRAL_PERCENT) {
    return { determined: false, reason: "neutral", margin };
  }

  const minMargin =
    totalQuestions > 0
      ? Math.max(
          2,
          Math.round(
            (MIN_MARGIN_BASE * MIN_MARGIN_REFERENCE_QUESTIONS) / totalQuestions,
          ),
        )
      : MIN_MARGIN_BASE;

  if (margin < minMargin) {
    return { determined: false, reason: "close", margin };
  }

  return { determined: true, reason: null, margin };
}

/** Подсказка под каждую причину неопределённости */
export const CONFIDENCE_HINTS: Record<ResultConfidenceReason, string> = {
  incomplete:
    "Ответь хотя бы на 60% вопросов, чтобы получить результат.",
  straightline:
    "Ответы слишком похожи. Попробуй выбирать более определённо.",
  neutral: "По ответам нельзя понять, что тебе ближе. Попробуй ещё раз.",
  close:
    "Несколько профессий почти одинаково подходят — посмотри топ-3 ниже.",
};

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
