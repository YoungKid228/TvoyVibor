/**
 * Проверка банков утверждений профориентационных тестов.
 *
 * Запуск: `npm run validate:tests` (vite-node).
 *
 * Модуль экспортирует функции, чтобы его можно было импортировать из
 * vitest-теста; побочный вывод происходит только при прямом запуске файла.
 */
import {
  PROFESSION_IDS,
  scoreOrientationTest,
  scoreProfessions,
  TRAITS,
  weightFor,
} from "../src/lib/orientationScoring";
import type { OrientationTest } from "../src/types/orientation";
import data from "../src/data/orientation-tests.json";

export type TestBank = OrientationTest;

export function loadTests(): TestBank[] {
  return (data as { tests: OrientationTest[] }).tests;
}

/**
 * Термины, которые нельзя использовать в школьном банке: школьник их не знает
 * и не может оценить утверждение.
 */
const SCHOOL_FORBIDDEN_TERMS = [
  "себестоимость",
  "амортизац",
  "ликвидност",
  "дебиторск",
  "хеджирован",
  "маржинальност",
  "ндс",
  "1с",
  "тендер",
  "бухгалтерский баланс",
  "кредитная история",
  "фгос",
  "ооп",
];

/** Ограничения длины текста утверждения */
const MAX_TEXT_LENGTH: Record<string, number> = {
  school: 100,
  adult: 160,
};

export type Problem = {
  test: string;
  check: string;
  detail: string;
};

/** Утверждения теста */
function statementsOf(test: TestBank) {
  return test.blocks.flatMap((block) => block.statements);
}

/**
 * Ответы, при которых каждый блок даёт нужный процент:
 * 100% — все «5», 0% — все «1», промежуточный — сумма, дающая ~60%.
 *
 * Промежуточный процент берётся выше порогов профилей («меньше 55/50%»),
 * иначе блок без условия сам выполнял бы чужое условие и профиль
 * перехватывался бы более ранним правилом.
 */
export function answersForBlocks(
  test: TestBank,
  target: Record<string, "high" | "low" | "mid">,
): Record<string, number> {
  const answers: Record<string, number> = {};
  for (const block of test.blocks) {
    const mode = target[block.id] ?? "mid";
    const n = block.statements.length;
    // Целевая сумма: 100% → 5n, ~5% → низкий процент, промежуточная → ~60% шкалы
    const targetSum =
      mode === "high"
        ? 5 * n
        : mode === "low"
          ? Math.round(n + 4 * n * 0.05)
          : Math.round(n + 4 * n * 0.6);
    const values = new Array<number>(n).fill(3);
    let delta = targetSum - 3 * n;
    let index = 0;
    while (delta !== 0 && index < n * 4) {
      const step = delta > 0 ? 1 : -1;
      const next = values[index % n] + step;
      if (next < 1 || next > 5) {
        index++;
        continue;
      }
      values[index % n] = next;
      delta -= step;
      index++;
    }
    block.statements.forEach((statement, index) => {
      answers[statement.id] = values[index];
    });
  }
  return answers;
}

/**
 * Целевой режим блока по условию профиля:
 * есть `gte` — блок должен быть высоким, есть `lt` — низким, иначе — средний.
 */
function targetForProfile(
  test: TestBank,
  profileIndex: number,
): Record<string, "high" | "low" | "mid"> {
  const profile = test.blockProfiles[profileIndex];
  const target: Record<string, "high" | "low" | "mid"> = {};
  for (const block of test.blocks) {
    const condition = profile.condition.all.find((c) => c.block === block.id);
    if (!condition) {
      target[block.id] = "mid";
      continue;
    }
    if (condition.gte != null) target[block.id] = "high";
    else if (condition.lt != null) target[block.id] = "low";
    else target[block.id] = "mid";
  }
  return target;
}

export type ProfileSimulation = {
  testId: string;
  profileId: string;
  /** Профиль, который выбрал подсчёт */
  matchedProfileId: string | null;
  /** Полоса результата */
  bandId: string;
  bandRange: string;
  /** Профессия с наибольшим процентом по этим ответам */
  topProfessionId: string | null;
  topProfessionPercent: number;
};

/** Прогон по каждому профилю: подбираем ответы и проверяем, что выбрал нужный профиль */
export function simulate(): ProfileSimulation[] {
  const rows: ProfileSimulation[] = [];
  for (const test of loadTests()) {
    test.blockProfiles.forEach((profile, index) => {
      const answers = answersForBlocks(test, targetForProfile(test, index));
      const result = scoreOrientationTest(test, answers, null);
      const scored = scoreProfessions(test, answers);
      rows.push({
        testId: test.id,
        profileId: profile.id,
        matchedProfileId: result.profile?.id ?? null,
        bandId: result.band.id,
        bandRange: result.band.range,
        topProfessionId: scored[0]?.id ?? null,
        topProfessionPercent: scored[0]?.percent ?? 0,
      });
    });
  }
  return rows;
}

/** Проверки данных и раунжирования */
export function validateAll(): Problem[] {
  const problems: Problem[] = [];
  const tests = loadTests();
  const add = (test: string, check: string, detail: string) =>
    problems.push({ test, check, detail });

  // 1. Два независимых банка
  if (tests.length !== 2) {
    add("все", "два банка", `в файле ${tests.length} тестов, ожидалось 2`);
  }
  const audiences = new Set(tests.map((t) => t.audience));
  if (!audiences.has("school") || !audiences.has("adult")) {
    add("все", "аудитории", `аудитории: ${[...audiences].join(", ")}`);
  }
  const ids = new Set<string>();
  for (const test of tests) {
    if (ids.has(test.id)) add(test.id, "уникальный id", "id теста повторяется");
    ids.add(test.id);
  }

  const seenStatementIds = new Set<string>();
  const seenTexts = new Map<string, string>();
  for (const test of tests) {
    const statements = statementsOf(test);
    const limit = MAX_TEXT_LENGTH[test.audience] ?? 160;

    // 2. Утверждения: уникальные id и тексты
    for (const statement of statements) {
      if (seenStatementIds.has(statement.id)) {
        add(test.id, "уникальный id утверждения", statement.id);
      }
      seenStatementIds.add(statement.id);

      const previous = seenTexts.get(statement.text);
      if (previous) {
        add(test.id, "уникальный текст", `"${statement.text}" уже есть в ${previous}`);
      } else {
        seenTexts.set(statement.text, test.id);
      }

      if (statement.text.length > limit) {
        add(
          test.id,
          `длина текста ≤ ${limit}`,
          `${statement.id}: ${statement.text.length} символов`,
        );
      }
    }

    // 3. Школьный банк: без профессионального жаргона
    if (test.audience === "school") {
      for (const statement of statements) {
        const lower = statement.text.toLowerCase();
        for (const term of SCHOOL_FORBIDDEN_TERMS) {
          if (lower.includes(term)) {
            add(
              test.id,
              "без запрещённых терминов",
              `${statement.id}: «${term}» в «${statement.text}»`,
            );
          }
        }
      }
    }

    // 4. Полосы результата покрывают весь диапазон баллов без дыр и пересечений
    const minTotal = statements.length;
    const maxTotal = statements.length * 5;
    const sorted = [...test.resultBands].sort((a, b) => a.min - b.min);
    let cursor = minTotal;
    for (const band of sorted) {
      if (band.min > cursor) {
        add(
          test.id,
          "полосы без дыр",
          `пропущены баллы ${cursor}…${band.min - 1}`,
        );
      }
      if (band.min < cursor) {
        add(
          test.id,
          "полосы без пересечений",
          `полоса ${band.id} начинается с ${band.min}, а предыдущая кончилась на ${cursor - 1}`,
        );
      }
      cursor = Math.max(cursor, band.max + 1);
    }
    if (cursor <= maxTotal) {
      add(
        test.id,
        "полосы без дыр",
        `пропущены баллы ${cursor}…${maxTotal}`,
      );
    }

    // 6. Каждый профиль достижим: подбираем ответы и ждём именно его
    test.blockProfiles.forEach((profile, index) => {
      const answers = answersForBlocks(test, targetForProfile(test, index));
      const result = scoreOrientationTest(test, answers, null);
      if (result.profile?.id !== profile.id) {
        add(
          test.id,
          "профиль достижим",
          `${profile.id}: подсчёт выбрал ${result.profile?.id ?? "ничего"}`,
        );
      }
    });

    // 7. У каждого утверждения есть признак из списка признаков
    for (const statement of statements) {
      if (!statement.trait) {
        add(test.id, "у утверждения есть признак", statement.id);
        continue;
      }
      if (!TRAITS.includes(statement.trait)) {
        add(
          test.id,
          "признак из списка",
          `${statement.id}: «${statement.trait}»`,
        );
      }
    }

    // 8. Векторы весов профессий внутри банка попарно различны
    const vectors = new Map<string, string>();
    for (const id of PROFESSION_IDS) {
      const vector = statements
        .map((s) => weightFor(s.trait, id))
        .join(",");
      const previous = vectors.get(vector);
      if (previous) {
        add(
          test.id,
          "вектора весов различны",
          `${id} совпадает с ${previous}`,
        );
      } else {
        vectors.set(vector, id);
      }
    }

    // 8а. Признаки: все представлены, на признак — не больше трёх утверждений
    const traitCount = new Map<string, number>();
    for (const statement of statements) {
      const trait = statement.trait;
      if (!trait) continue;
      traitCount.set(trait, (traitCount.get(trait) ?? 0) + 1);
    }
    for (const trait of TRAITS) {
      const count = traitCount.get(trait) ?? 0;
      if (count === 0) {
        add(test.id, "все признаки представлены", `«${trait}» не встречается`);
      }
      if (count > 3) {
        add(
          test.id,
          "на признак не больше трёх утверждений",
          `«${trait}»: ${count}`,
        );
      }
    }
    for (const trait of traitCount.keys()) {
      if (!TRAITS.includes(trait)) {
        add(test.id, "признак из списка", `«${trait}»`);
      }
    }

    // 8б. Масса весов профессий: профессия не ранжируется по одному-двум вопросам
    const total = statements.length;
    for (const id of PROFESSION_IDS) {
      const weights = statements.map((s) => weightFor(s.trait, id));
      const mass = weights.reduce((sum, w) => sum + Math.abs(w), 0);
      if (mass < total * 0.9 || mass > total * 2) {
        add(
          test.id,
          "масса весов профессии в допустимом диапазоне",
          `${id}: ${mass} при ${total} утверждениях`,
        );
      }
      const strong = weights.filter((w) => w === 3).length;
      if (strong < 1) {
        add(test.id, "есть утверждение с весом 3", `${id}: ${strong}`);
      }
    }

    // 8в. У каждой профессии есть признак, где она выделяется сильнее остальных
    for (const id of PROFESSION_IDS) {
      const found = statements.some((statement) => {
        const own = weightFor(statement.trait, id);
        if (own !== 3) return false;
        const lower = PROFESSION_IDS.filter((other) => other !== id).filter(
          (other) => weightFor(statement.trait, other) < own,
        ).length;
        return lower >= 5;
      });
      if (!found) {
        add(
          test.id,
          "есть утверждение, где профессия выделяется сильнее остальных",
          id,
        );
      }
    }

    // 9. Симуляция: по профилю профессии побеждает именно она
    for (const kind of ["strong", "moderate"] as const) {
      for (const row of simulateProfessions(kind)) {
        if (row.testId !== test.id) continue;
        if (row.place !== 1) {
          add(
            test.id,
            `симуляция ${kind}: побеждает цель`,
            `${row.professionId} на месте ${row.place} (${row.percent}%)`,
          );
        }
      }
    }

    // 10. Шум: цель в топ-3 не менее 95% прогонов и никогда на последнем месте
    for (const id of PROFESSION_IDS) {
      const places: number[] = [];
      for (let seed = 0; seed < NOISY_RUNS; seed++) {
        places.push(noisyPlace(test, id, seed));
      }
      const top3 = places.filter((place) => place <= 3).length;
      if (top3 < NOISY_RUNS * 0.95) {
        add(
          test.id,
          "шум: цель в топ-3 не менее 95%",
          `${id}: ${top3} из ${NOISY_RUNS}`,
        );
      }
      const last = places.filter((place) => place === PROFESSION_IDS.length).length;
      if (last > 0) {
        add(
          test.id,
          "шум: цель не на последнем месте",
          `${id}: ${last} из ${NOISY_RUNS}`,
        );
      }
    }
  }

  return problems;
}

/* ---------- Весовые профили профессий ---------- */

/** Детерминированный генератор случайных чисел (mulberry32) */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Профиль ответов профессии: 5 там, где вес высокий, 1 — где низкий */
export type ProfileKind = "strong" | "moderate" | "noisy";

export function answersForProfession(
  test: TestBank,
  professionId: string,
  kind: ProfileKind,
  seed = 0,
): Record<string, number> {
  const statements = statementsOf(test);
  const answers: Record<string, number> = {};
  for (const statement of statements) {
    const w = weightFor(statement.trait, professionId);
    if (kind === "strong") {
      answers[statement.id] = w >= 2 ? 5 : w <= -1 ? 1 : 3;
    } else {
      answers[statement.id] = w > 0 ? 4 : w < 0 ? 2 : 3;
    }
  }
  if (kind === "noisy") {
    const random = mulberry32(
      hashString(`${test.id}:${professionId}:${seed}`),
    );
    for (let i = 0; i < 4; i++) {
      const index = Math.floor(random() * statements.length);
      const statement = statements[index];
      const current = answers[statement.id];
      const shift = random() < 0.5 ? -1 : 1;
      answers[statement.id] = Math.min(5, Math.max(1, current + shift));
    }
  }
  return answers;
}

export type ProfessionSimulation = {
  testId: string;
  professionId: string;
  /** Место профессии-цели в рейтинге (1 — первое место) */
  place: number;
  /** Процент профессии-цели */
  percent: number;
  /** Проценты всех профессий по убыванию */
  ranking: { id: string; percent: number }[];
};

/** Прогон по каждой профессии: побеждает ли именно она */
export function simulateProfessions(kind: ProfileKind): ProfessionSimulation[] {
  const rows: ProfessionSimulation[] = [];
  for (const test of loadTests()) {
    for (const id of PROFESSION_IDS) {
      const answers = answersForProfession(test, id, kind);
      const scored = scoreProfessions(test, answers);
      const place = scored.findIndex((p) => p.id === id) + 1;
      rows.push({
        testId: test.id,
        professionId: id,
        place,
        percent: scored.find((p) => p.id === id)?.percent ?? 0,
        ranking: scored.map((p) => ({ id: p.id, percent: p.percent })),
      });
    }
  }
  return rows;
}

/** Сколько прогонов шума делаем для проверки порогов */
export const NOISY_RUNS = 100;

/** Место профессии-цели при зашумлённых ответах (прогон с одним seed) */
export function noisyPlace(
  test: TestBank,
  professionId: string,
  seed: number,
): number {
  const answers = answersForProfession(test, professionId, "noisy", seed);
  const scored = scoreProfessions(test, answers);
  return scored.findIndex((p) => p.id === professionId) + 1;
}

/** Печать таблицы симуляции профессий */
function printProfessionTable() {
  const header = [
    "тест",
    "профессия",
    "strong",
    "moderate",
    "noisy: 1 место",
    "noisy: топ-3",
    "noisy: последнее",
  ];
  const strong = simulateProfessions("strong");
  const moderate = simulateProfessions("moderate");
  const table = strong.map((row) => {
    const mid = moderate.find(
      (r) => r.testId === row.testId && r.professionId === row.professionId,
    );
    const test = loadTests().find((t) => t.id === row.testId)!;
    const places: number[] = [];
    for (let seed = 0; seed < NOISY_RUNS; seed++) {
      places.push(noisyPlace(test, row.professionId, seed));
    }
    const first = places.filter((p) => p === 1).length;
    const top3 = places.filter((p) => p <= 3).length;
    const last = places.filter((p) => p === places.length).length;
    return [
      row.testId,
      row.professionId,
      String(row.place),
      String(mid?.place ?? "—"),
      `${first}/${NOISY_RUNS}`,
      `${top3}/${NOISY_RUNS}`,
      `${last}/${NOISY_RUNS}`,
    ];
  });
  const widths = header.map((h, i) =>
    Math.max(h.length, ...table.map((row) => row[i].length)),
  );
  const line = (cells: string[]) =>
    cells.map((c, i) => c.padEnd(widths[i])).join("  ");
  console.log(line(header));
  console.log(widths.map((w) => "─".repeat(w)).join("  "));
  for (const row of table) console.log(line(row));
}

/** Печать таблицы симуляции */
function printTable(rows: ProfileSimulation[]) {
  const header = [
    "тест",
    "профиль",
    "выбран профиль",
    "полоса",
    "топ-профессия",
  ];
  const table = rows.map((r) => [
    r.testId,
    r.profileId,
    r.matchedProfileId ?? "—",
    r.bandRange,
    `${r.topProfessionId ?? "—"} ${r.topProfessionPercent}%`,
  ]);
  const widths = header.map((h, i) =>
    Math.max(h.length, ...table.map((row) => row[i].length)),
  );
  const line = (cells: string[]) =>
    cells.map((c, i) => c.padEnd(widths[i])).join("  ");
  console.log(line(header));
  console.log(widths.map((w) => "─".repeat(w)).join("  "));
  for (const row of table) console.log(line(row));
}

function main() {
  const problems = validateAll();
  const rows = simulate();
  console.log("Симуляция профилей по блокам:");
  printTable(rows);
  console.log("\nСимуляция профессий (место цели в рейтинге):");
  printProfessionTable();
  if (problems.length > 0) {
    console.error(`\nПроблемы (${problems.length}):`);
    for (const p of problems) {
      console.error(`  [${p.test}] ${p.check}: ${p.detail}`);
    }
    throw new Error("Проверка банков утверждений не пройдена");
  }
  console.log(`\nПроблем нет. Проверено тестов: ${loadTests().length}.`);
}

// Побочный вывод — только при прямом запуске файла, не при импорте из vitest
if (import.meta.env.MODE !== "test") main();
