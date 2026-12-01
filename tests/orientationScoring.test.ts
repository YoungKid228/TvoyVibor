import { describe, expect, it } from "vitest";
import orientationTestsData from "../src/data/orientation-tests.json";
import {
  findBand,
  findBlockProfile,
  percentFromSum,
  scoreBlocks,
  scoreOrientationTest,
} from "../src/lib/orientationScoring";
import type { OrientationTest } from "../src/types/orientation";

const { tests } = orientationTestsData as unknown as {
  tests: OrientationTest[];
};
const school = tests.find((t) => t.audience === "school")!;
const adult = tests.find((t) => t.audience === "adult")!;

/** Ответы «5» на все утверждения блока */
function answerAll(test: OrientationTest, value: number): Record<string, number> {
  const answers: Record<string, number> = {};
  for (const block of test.blocks) {
    for (const statement of block.statements) {
      answers[statement.id] = value;
    }
  }
  return answers;
}

describe("percentFromSum", () => {
  it("gives 0 % for the minimum and 100 % for the maximum", () => {
    expect(percentFromSum(7, 7)).toBe(0);
    expect(percentFromSum(35, 7)).toBe(100);
    expect(percentFromSum(21, 7)).toBe(50);
  });

  it("returns 0 instead of NaN for an empty block", () => {
    expect(percentFromSum(0, 0)).toBe(0);
  });
});

describe("scoreBlocks", () => {
  it("sums answers per block and counts the range", () => {
    const answers = answerAll(school, 4);
    const blocks = scoreBlocks(school, answers);
    expect(blocks.map((b) => b.sum)).toEqual([24, 28, 28]);
    expect(blocks.map((b) => b.min)).toEqual([6, 7, 7]);
    expect(blocks.map((b) => b.max)).toEqual([30, 35, 35]);
    expect(blocks.map((b) => b.skipped)).toEqual([0, 0, 0]);
  });

  it("counts skipped statements separately", () => {
    const answers = answerAll(school, 5);
    delete answers[school.blocks[0].statements[0].id];
    const blocks = scoreBlocks(school, answers);
    expect(blocks[0].sum).toBe(25);
    expect(blocks[0].skipped).toBe(1);
  });
});

describe("findBand", () => {
  it("maps the maximum of Тест 1 to the top band", () => {
    expect(findBand(school, 100).id).toBe("base-strong");
    expect(findBand(school, 80).id).toBe("base-strong");
    expect(findBand(school, 79).id).toBe("base-good");
    expect(findBand(school, 60).id).toBe("base-good");
    expect(findBand(school, 45).id).toBe("base-interest");
    expect(findBand(school, 25).id).toBe("base-familiar");
    expect(findBand(school, 20).id).toBe("base-no-response");
  });

  it("maps the maximum of Тест 2 to the top band", () => {
    expect(findBand(adult, 160).id).toBe("high-fit");
    expect(findBand(adult, 141).id).toBe("high-fit");
    expect(findBand(adult, 140).id).toBe("fit");
    expect(findBand(adult, 122).id).toBe("fit");
    expect(findBand(adult, 121).id).toBe("partial-fit");
    expect(findBand(adult, 96).id).toBe("partial-fit");
    expect(findBand(adult, 95).id).toBe("weak-base");
    expect(findBand(adult, 71).id).toBe("weak-base");
    expect(findBand(adult, 70).id).toBe("start-point");
    expect(findBand(adult, 32).id).toBe("start-point");
  });
});

describe("findBlockProfile", () => {
  it("Тест 1: высокие интерес и умения дают профиль «дело нравится, умения есть»", () => {
    const blocks = scoreBlocks(school, answerAll(school, 5));
    expect(findBlockProfile(school, blocks)?.id).toBe("interest-and-skills");
  });

  it("Тест 1: высокий интерес при низких умениях даёт профиль про математику", () => {
    const answers = answerAll(school, 5);
    for (const statement of school.blocks[1].statements) answers[statement.id] = 1;
    const blocks = scoreBlocks(school, answers);
    expect(findBlockProfile(school, blocks)?.id).toBe("interest-only");
  });

  it("Тест 1: низкие блоки дают профиль «направление не проверено»", () => {
    const blocks = scoreBlocks(school, answerAll(school, 1));
    expect(findBlockProfile(school, blocks)?.id).toBe("all-low");
  });

  it("Тест 2: цель, опыт и готовность выше 70 % дают профиль «поступать»", () => {
    const blocks = scoreBlocks(adult, answerAll(adult, 5));
    expect(findBlockProfile(adult, blocks)?.id).toBe("goal-exp-format");
  });

  it("Тест 2: слабый маршрут поступления определяется отдельно", () => {
    const answers = answerAll(adult, 5);
    // блок Г (маршрут поступления) провален, остальные в норме
    for (const statement of adult.blocks[3].statements) answers[statement.id] = 1;
    for (const statement of adult.blocks[1].statements) answers[statement.id] = 1;
    const blocks = scoreBlocks(adult, answers);
    const profile = findBlockProfile(adult, blocks);
    expect(profile?.id).toBe("route-weak");
  });
});

describe("scoreOrientationTest", () => {
  it("Тест 1: максимум даёт 100 баллов, минимум — 20", () => {
    const max = scoreOrientationTest(school, answerAll(school, 5), null);
    expect(max.total).toBe(100);
    expect(max.percent).toBe(100);
    expect(max.band.id).toBe("base-strong");

    const min = scoreOrientationTest(school, answerAll(school, 1), null);
    expect(min.total).toBe(20);
    expect(min.percent).toBe(0);
    expect(min.band.id).toBe("base-no-response");
  });

  it("Тест 2: процент считается по формуле (балл − 32) ÷ 128", () => {
    const answers = answerAll(adult, 4);
    const result = scoreOrientationTest(adult, answers, null);
    expect(result.total).toBe(128);
    expect(result.totalMin).toBe(32);
    expect(result.totalMax).toBe(160);
    expect(result.percent).toBe(Math.round(((128 - 32) / 128) * 100));
  });

  it("считает верные задачи и подбирает вывод", () => {
    const answers = answerAll(school, 4);
    const taskAnswers = Object.fromEntries(
      school.tasks.items.map((item) => [item.id, item.answerIndex]),
    );
    const result = scoreOrientationTest(school, answers, taskAnswers);
    expect(result.taskCorrect).toBe(5);
    expect(result.taskVerdict?.max).toBe(5);

    const wrong = Object.fromEntries(
      school.tasks.items.map((item) => [item.id, (item.answerIndex + 1) % 4]),
    );
    const wrongResult = scoreOrientationTest(school, answers, wrong);
    expect(wrongResult.taskCorrect).toBe(0);
    expect(wrongResult.taskVerdict?.min).toBe(0);
  });

  it("без блока задач вывод по ним отсутствует", () => {
    const result = scoreOrientationTest(school, answerAll(school, 3), null);
    expect(result.taskCorrect).toBeNull();
    expect(result.taskVerdict).toBeNull();
  });
});
