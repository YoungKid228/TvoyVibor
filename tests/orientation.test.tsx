import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import OrientationTestPage from "../src/pages/OrientationTestPage";
import OrientationResultScreen from "../src/components/orientation/OrientationResultScreen";
import orientationTestsData from "../src/data/orientation-tests.json";
import { scoreOrientationTest } from "../src/lib/orientationScoring";
import type { OrientationTest } from "../src/types/orientation";

const { tests } = orientationTestsData as unknown as {
  tests: OrientationTest[];
};
const school = tests.find((t) => t.audience === "school")!;
const adult = tests.find((t) => t.audience === "adult")!;

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function answersOf(test: OrientationTest, value: number): Record<string, number> {
  const answers: Record<string, number> = {};
  for (const block of test.blocks) {
    for (const statement of block.statements) answers[statement.id] = value;
  }
  return answers;
}

/** Ответы, дающие ровно указанную сумму баллов */
function answersForTotal(
  test: OrientationTest,
  total: number,
): Record<string, number> {
  const statements = test.blocks.flatMap((b) => b.statements);
  const answers: Record<string, number> = {};
  let rest = total - statements.length;
  for (const statement of statements) {
    const add = Math.min(4, Math.max(0, rest));
    answers[statement.id] = 1 + add;
    rest -= add;
  }
  return answers;
}

describe("OrientationResultScreen", () => {
  it("показывает свой экран окончания для каждого диапазона балла", () => {
    const headlines = new Set<string>();
    for (const band of school.resultBands) {
      // по одному ответу в каждую полосу: берём середину диапазона
      const target = Math.floor((band.min + band.max) / 2);
      const result = scoreOrientationTest(
        school,
        answersForTotal(school, target),
        null,
      );
      expect(result.band.id).toBe(band.id);
      const { getByTestId, getByText } = render(
        <OrientationResultScreen
          test={school}
          result={result}
          onRestart={() => {}}
          onNavigate={() => {}}
        />,
      );
      expect(getByTestId("result-ending")).toBeTruthy();
      headlines.add(getByText(result.band.ending.headline).textContent!);
      cleanup();
    }
    // пять диапазонов — пять разных экранов окончания
    expect(headlines.size).toBe(5);
  });

  it("показывает суммы по блокам и профиль по результатам блоков", () => {
    const result = scoreOrientationTest(school, answersOf(school, 5), null);
    const { getByText } = render(
      <OrientationResultScreen
        test={school}
        result={result}
        onRestart={() => {}}
        onNavigate={() => {}}
      />,
    );
    expect(getByText("Результат по блокам")).toBeTruthy();
    expect(getByText("30 из 30 · 100%")).toBeTruthy();
    expect(getByText("Дело нравится, умения есть.")).toBeTruthy();
  });

  it("вызывает переход по кнопке экрана окончания", () => {
    const result = scoreOrientationTest(school, answersOf(school, 5), null);
    const onNavigate = vi.fn();
    const { getAllByTestId } = render(
      <OrientationResultScreen
        test={school}
        result={result}
        onRestart={() => {}}
        onNavigate={onNavigate}
      />,
    );
    fireEvent.click(
      getAllByTestId("result-action").find((el) =>
        el.textContent?.includes("Банковское дело"),
      )!,
    );
    expect(onNavigate).toHaveBeenCalledWith({
      kind: "program",
      programId: "banking",
    });
  });

  it("у низкого результата есть переход в игру, а не только в направления", () => {
    const result = scoreOrientationTest(school, answersOf(school, 1), null);
    const { getAllByTestId } = render(
      <OrientationResultScreen
        test={school}
        result={result}
        onRestart={() => {}}
        onNavigate={() => {}}
      />,
    );
    const labels = getAllByTestId("result-action").map((el) => el.textContent);
    expect(labels.join(" ")).toContain("экономическую игру");
  });

  it("кнопки нарастают вместе с баллом: от игры к конкретным программам", () => {
    const labelsOf = (total: number) => {
      const result = scoreOrientationTest(
        school,
        answersForTotal(school, total),
        null,
      );
      const { getAllByTestId } = render(
        <OrientationResultScreen
          test={school}
          result={result}
          onRestart={() => {}}
          onNavigate={() => {}}
        />,
      );
      const labels = getAllByTestId("result-action").map((el) => el.textContent);
      cleanup();
      return labels.join(" | ");
    };

    // 20–24: только игра
    expect(labelsOf(22)).toBe("Попробовать экономическую игру");
    // 25–44: галерея и игра
    expect(labelsOf(34)).toContain("галерее");
    expect(labelsOf(34)).toContain("экономическую игру");
    // 45–59: СПО и направления
    expect(labelsOf(52)).toContain("Экономика и бухгалтерский учёт");
    expect(labelsOf(52)).toContain("Направления подготовки");
    // 60–79: СПО, банковское дело и галерея
    expect(labelsOf(70)).toContain("Банковское дело");
    expect(labelsOf(70)).toContain("галерее");
    // 80–100: СПО, банковское дело, бакалавриат и галерея
    expect(labelsOf(90)).toContain("Финансы и кредит");
    expect(labelsOf(90)).toContain("галерее");
  });
});

describe("OrientationTestPage", () => {
  it("проводит по блокам по очереди и показывает результат", () => {
    const { getByTestId, getAllByTestId, queryAllByTestId } = render(
      <OrientationTestPage test={school} onExit={() => {}} onNavigate={() => {}} />,
    );

    // экран введения
    expect(getByTestId("next-btn").textContent).toContain("Начать тест");
    fireEvent.click(getByTestId("next-btn"));

    // экран блока: видно, что измеряет блок
    expect(queryAllByTestId("answer-option")).toHaveLength(0);
    expect(getByTestId("next-btn").textContent).toContain("Начать блок");
    fireEvent.click(getByTestId("next-btn"));

    // утверждения первого блока
    expect(getAllByTestId("answer-option")).toHaveLength(5);

    // отвечаем на всё и доходим до результата
    for (let i = 0; i < 20; i++) {
      if (queryAllByTestId("answer-option").length === 0) {
        fireEvent.click(getByTestId("next-btn")); // «Начать блок»
      }
      fireEvent.click(getAllByTestId("answer-option")[0]);
      fireEvent.click(getByTestId("next-btn"));
    }

    // блок задач можно пропустить
    expect(getByTestId("skip-tasks-btn")).toBeTruthy();
    fireEvent.click(getByTestId("skip-tasks-btn"));
    expect(getByTestId("result-screen")).toBeTruthy();
  });

  it("взрослый тест содержит четыре блока", () => {
    const { getByTestId, getAllByTestId } = render(
      <OrientationTestPage test={adult} onExit={() => {}} onNavigate={() => {}} />,
    );
    fireEvent.click(getByTestId("next-btn"));
    fireEvent.click(getByTestId("next-btn"));
    expect(getAllByTestId("answer-option")).toHaveLength(5);
    // первый блок взрослого теста — «Блок А. Мотивация и карьерная цель»
    expect(getByTestId("progress-bar").textContent).toContain("1 / 32");
  });
});
