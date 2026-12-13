import { describe, expect, it } from "vitest";
import {
  answersForProfession,
  simulate,
  simulateProfessions,
  validateAll,
} from "../scripts/validate_tests";
import {
  getResultConfidence,
  scoreOrientationTest,
  scoreProfessions,
  weightFor,
} from "../src/lib/orientationScoring";
import orientationTestsData from "../src/data/orientation-tests.json";
import blueprint from "../src/data/testBlueprint.json";
import type { OrientationTest } from "../src/types/orientation";

const { tests } = orientationTestsData as unknown as {
  tests: OrientationTest[];
};
const school = tests.find((t) => t.audience === "school")!;
const adult = tests.find((t) => t.audience === "adult")!;

function statementsCount(test: OrientationTest): number {
  return test.blocks.reduce((sum, b) => sum + b.statements.length, 0);
}

describe("банки утверждений", () => {
  it("проходят все проверки данных", () => {
    expect(validateAll()).toEqual([]);
  });

  it("в файле два независимых банка с разными текстами", () => {
    expect(tests).toHaveLength(2);
    const [first, second] = tests;
    const idsOf = (test: OrientationTest) =>
      test.blocks.flatMap((b) => b.statements.map((s) => s.id));
    const textsOf = (test: OrientationTest) =>
      test.blocks.flatMap((b) => b.statements.map((s) => s.text));

    expect(new Set(idsOf(first)).size).toBe(idsOf(first).length);
    expect(new Set(idsOf(second)).size).toBe(idsOf(second).length);
    expect(idsOf(first).filter((id) => idsOf(second).includes(id))).toEqual([]);
    expect(textsOf(first).filter((t) => textsOf(second).includes(t))).toEqual([]);
  });

  it("в каждом банке представлены все 15 признаков, на признак — не больше трёх утверждений", () => {
    const expected = new Set(blueprint.traits);
    for (const test of tests) {
      const counts = new Map<string, number>();
      for (const statement of test.blocks.flatMap((b) => b.statements)) {
        counts.set(statement.trait!, (counts.get(statement.trait!) ?? 0) + 1);
      }
      expect(new Set(counts.keys())).toEqual(expected);
      for (const [trait, count] of counts) {
        expect(count, `${test.id}/${trait}`).toBeLessThanOrEqual(3);
      }
    }
  });

  it("у каждой профессии есть признак, где она выделяется сильнее остальных", () => {
    const matrix = blueprint.matrix as Record<string, Record<string, number>>;
    const ids = Object.keys(matrix);
    for (const id of ids) {
      const signature = blueprint.traits.some((trait) => {
        const own = matrix[id][trait];
        if (own !== 3) return false;
        const lower = ids
          .filter((other) => other !== id)
          .filter((other) => matrix[other][trait] < own).length;
        return lower >= 5;
      });
      expect(signature, id).toBe(true);
    }
  });

  it("школьный банк не содержит профессионального жаргона", () => {
    const forbidden = [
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
    ];
    const texts = school.blocks
      .flatMap((b) => b.statements.map((s) => s.text))
      .map((t) => t.toLowerCase());
    for (const text of texts) {
      for (const term of forbidden) {
        expect(text.includes(term)).toBe(false);
      }
    }
  });

  it("каждый профиль блоков достижим: симуляция выбирает именно его", () => {
    const rows = simulate();
    expect(rows.length).toBe(
      school.blockProfiles.length + adult.blockProfiles.length,
    );
    for (const row of rows) {
      expect(row.matchedProfileId).toBe(row.profileId);
    }
  });
});

describe("весовая модель профессий", () => {
  it("у каждого утверждения есть признак из матрицы", () => {
    for (const test of tests) {
      for (const statement of test.blocks.flatMap((b) => b.statements)) {
        expect(statement.trait).toBeTruthy();
        expect(blueprint.traits).toContain(statement.trait);
      }
    }
  });

  it("вес утверждения берётся из строки матрицы", () => {
    const statement = school.blocks[0].statements[0];
    const matrix = blueprint.matrix as Record<
      string,
      Record<string, number>
    >;
    for (const [professionId, row] of Object.entries(matrix)) {
      expect(weightFor(statement.trait, professionId)).toBe(
        row[statement.trait as string],
      );
    }
  });

  it("веса профессий попарно различны внутри банка", () => {
    for (const test of tests) {
      const statements = test.blocks.flatMap((b) => b.statements);
      const vectors = new Map<string, string>();
      for (const professionId of Object.keys(blueprint.matrix)) {
        const vector = statements
          .map((s) => weightFor(s.trait, professionId))
          .join(",");
        expect(vectors.has(vector)).toBe(false);
        vectors.set(vector, professionId);
      }
    }
  });

  it("по осмысленному профилю побеждает именно та профессия", () => {
    for (const kind of ["strong", "moderate"] as const) {
      for (const row of simulateProfessions(kind)) {
        expect(row.place).toBe(1);
      }
    }
  });

  it("при шуме профессия остаётся в тройке лидеров", () => {
    for (const row of simulateProfessions("noisy")) {
      expect(row.place).toBeLessThanOrEqual(3);
    }
  });

  it("осмысленный профиль бухгалтера даёт определённый результат", () => {
    const answers = answersForProfession(school, "accountant", "strong");
    const scored = scoreProfessions(school, answers);
    const confidence = getResultConfidence(
      scored,
      answers,
      statementsCount(school),
    );
    expect(scored[0].id).toBe("accountant");
    expect(confidence.determined).toBe(true);
    expect(confidence.reason).toBeNull();
  });
});

describe("достоверность результата", () => {
  it("все ответы «не знаю» — результат неопределённый (neutral)", () => {
    const answers: Record<string, number> = {};
    for (const statement of school.blocks.flatMap((b) => b.statements)) {
      answers[statement.id] = 3;
    }
    const result = scoreOrientationTest(school, answers, null);
    void result;
    const confidence = getResultConfidence(
      scoreProfessions(school, answers),
      answers,
      statementsCount(school),
    );
    expect(confidence.determined).toBe(false);
    expect(confidence.reason).toBe("neutral");
  });

  it("все ответы «точно про меня» — прямая линия (straightline)", () => {
    const answers: Record<string, number> = {};
    for (const statement of school.blocks.flatMap((b) => b.statements)) {
      answers[statement.id] = 5;
    }
    const confidence = getResultConfidence(
      scoreProfessions(school, answers),
      answers,
      statementsCount(school),
    );
    expect(confidence.determined).toBe(false);
    expect(confidence.reason).toBe("straightline");
  });

  it("отвечено меньше 60% утверждений — результат неполный (incomplete)", () => {
    const statements = school.blocks.flatMap((b) => b.statements);
    const answers: Record<string, number> = {};
    for (const statement of statements.slice(0, 10)) {
      answers[statement.id] = 5;
    }
    const confidence = getResultConfidence(
      scoreProfessions(school, answers),
      answers,
      statementsCount(school),
    );
    expect(confidence.determined).toBe(false);
    expect(confidence.reason).toBe("incomplete");
  });

  it("две профессии почти равны — близкие варианты (close)", () => {
    // Половина ответов «4», половина «5»: проценты профессий сближаются,
    // отрыв 1 п. п. — результат определить нельзя
    const statements = school.blocks.flatMap((b) => b.statements);
    const answers: Record<string, number> = {};
    statements.forEach((statement, index) => {
      answers[statement.id] = index % 2 === 0 ? 4 : 5;
    });
    answers[statements[0].id] = 3;
    answers[statements[2].id] = 5;
    const scored = scoreProfessions(school, answers);
    const confidence = getResultConfidence(
      scored,
      answers,
      statementsCount(school),
    );
    expect(confidence.margin).toBe(1);
    expect(confidence.determined).toBe(false);
    expect(confidence.reason).toBe("close");
  });

  it("отрыв в 2 п. п. — профессия уже определяется", () => {
    // Порог отрыва — 2 п. п.: типичный разрыв топ-1 и топ-2 равен 1–3 п. п.,
    // поэтому при 3 п. п. результат определённый
    const statements = school.blocks.flatMap((b) => b.statements);
    const answers: Record<string, number> = {};
    statements.forEach((statement, index) => {
      answers[statement.id] = index % 2 === 0 ? 4 : 5;
    });
    const scored = scoreProfessions(school, answers);
    const confidence = getResultConfidence(
      scored,
      answers,
      statementsCount(school),
    );
    expect(confidence.margin).toBe(3);
    expect(confidence.determined).toBe(true);
    expect(confidence.reason).toBeNull();
  });

  it("margin — разница процентов первой и второй профессии", () => {
    const answers = answersForProfession(school, "accountant", "strong");
    const scored = scoreProfessions(school, answers);
    const confidence = getResultConfidence(
      scored,
      answers,
      statementsCount(school),
    );
    expect(confidence.margin).toBe(scored[0].percent - scored[1].percent);
  });
});
