import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import OrientationTestPage from "../src/pages/OrientationTestPage";
import OrientationResultScreen from "../src/components/orientation/OrientationResultScreen";
import orientationTestsData from "../src/data/orientation-tests.json";
import professionsData from "../src/data/professions.json";
import {
  getResultConfidence,
  scoreOrientationTest,
  scoreProfessions,
} from "../src/lib/orientationScoring";
import { answersForProfession } from "../scripts/validate_tests";
import type { OrientationTest } from "../src/types/orientation";

const { tests } = orientationTestsData as unknown as {
  tests: OrientationTest[];
};
const school = tests.find((t) => t.audience === "school")!;
const adult = tests.find((t) => t.audience === "adult")!;
const professions = professionsData as { id: string; programId: string }[];

/** Ответы по всем утверждениям с заданным значением */
function answersOf(
  test: OrientationTest,
  value: number,
): Record<string, number> {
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

/** Профессии и достоверность по готовым ответам */
function scoredFor(test: OrientationTest, answers: Record<string, number>) {
  const scored = scoreProfessions(test, answers);
  const total = test.blocks.reduce(
    (sum, b) => sum + b.statements.length,
    0,
  );
  return {
    scored,
    confidence: getResultConfidence(scored, answers, total),
  };
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("OrientationResultScreen", () => {
  it("не показывает блок итоговой сводки", () => {
    for (const band of school.resultBands) {
      // по одному ответу в каждую полосу: берём середину диапазона
      const target = Math.floor((band.min + band.max) / 2);
      const answers = answersForTotal(school, target);
      const result = scoreOrientationTest(school, answers, null);
      expect(result.band.id).toBe(band.id);
      const { queryByTestId, queryByText } = render(
        <OrientationResultScreen
          test={school}
          result={result}
          scored={scoredFor(school, answers).scored}
          confidence={scoredFor(school, answers).confidence}
          onRestart={() => {}}
          onNavigate={() => {}}
        />,
      );
      expect(queryByTestId("result-ending")).toBeNull();
      expect(queryByText(result.band.ending.headline)).toBeNull();
      cleanup();
    }
  });

  it("показывает суммы по блокам и профиль по результатам блоков", () => {
    const answers = answersOf(school, 5);
    const result = scoreOrientationTest(school, answers, null);
    const { getByText } = render(
      <OrientationResultScreen
        test={school}
        result={result}
        scored={scoredFor(school, answers).scored}
        confidence={scoredFor(school, answers).confidence}
        onRestart={() => {}}
        onNavigate={() => {}}
      />,
    );
    expect(getByText("Результат по блокам")).toBeTruthy();
    expect(getByText("30 из 30 · 100%")).toBeTruthy();
    expect(getByText("Дело нравится, умения есть.")).toBeTruthy();
  });

  it("кнопки переходов соответствуют топ-3 профессиям результата", () => {
    const answers = answersOf(school, 5);
    const result = scoreOrientationTest(school, answers, null);
    const scored = scoredFor(school, answers).scored;
    const top = scored.slice(0, 3);
    const { getAllByTestId } = render(
      <OrientationResultScreen
        test={school}
        result={result}
        scored={scored}
        confidence={scoredFor(school, answers).confidence}
        onRestart={() => {}}
        onNavigate={() => {}}
      />,
    );
    const labels = getAllByTestId("result-action").map((el) => el.textContent);
    // по одной кнопке на каждую профессию топ-3
    // (плюс кнопка игры, если результат неопределённый)
    const { confidence } = scoredFor(school, answers);
    expect(labels).toHaveLength(confidence.determined ? top.length : top.length + 1);
    for (const profession of top) {
      expect(labels.join(" | ")).toContain(profession.title);
    }
  });

  it("переход по кнопке профессии ведёт на её программу", () => {
    const answers = answersOf(school, 5);
    const result = scoreOrientationTest(school, answers, null);
    const scored = scoredFor(school, answers).scored;
    const top = scored.slice(0, 3);
    const programId = professions.find((p) => p.id === top[0].id)?.programId;
    const onNavigate = vi.fn();
    const { getAllByTestId } = render(
      <OrientationResultScreen
        test={school}
        result={result}
        scored={scored}
        confidence={scoredFor(school, answers).confidence}
        onRestart={() => {}}
        onNavigate={onNavigate}
      />,
    );
    fireEvent.click(
      getAllByTestId("result-action").find((el) =>
        el.textContent?.includes(top[0].title),
      )!,
    );
    expect(onNavigate).toHaveBeenCalledWith({ kind: "program", programId });
  });

  it("направления подготовки — отдельная кнопка рядом с «Пройти заново»", () => {
    const answers = answersOf(school, 5);
    const result = scoreOrientationTest(school, answers, null);
    const onNavigate = vi.fn();
    const { getByTestId } = render(
      <OrientationResultScreen
        test={school}
        result={result}
        scored={scoredFor(school, answers).scored}
        confidence={scoredFor(school, answers).confidence}
        onRestart={() => {}}
        onNavigate={onNavigate}
      />,
    );
    expect(getByTestId("directions-btn")).toBeTruthy();
    expect(getByTestId("restart-btn")).toBeTruthy();
    fireEvent.click(getByTestId("directions-btn"));
    expect(onNavigate).toHaveBeenCalledWith({ kind: "directions" });
  });

  it("у низкого результата есть переход в игру, а не только в направления", () => {
    const answers = answersOf(school, 1);
    const result = scoreOrientationTest(school, answers, null);
    const { getAllByTestId } = render(
      <OrientationResultScreen
        test={school}
        result={result}
        scored={scoredFor(school, answers).scored}
        confidence={scoredFor(school, answers).confidence}
        onRestart={() => {}}
        onNavigate={() => {}}
      />,
    );
    const labels = getAllByTestId("result-action").map((el) => el.textContent);
    expect(labels.join(" ")).toContain("экономическую игру");
  });

  it("кнопки переходов не зависят от диапазона балла: это топ-3 профессий", () => {
    const labelsOf = (total: number) => {
      const answers = answersForTotal(school, total);
      const result = scoreOrientationTest(school, answers, null);
      const { getAllByTestId } = render(
        <OrientationResultScreen
          test={school}
          result={result}
          scored={scoredFor(school, answers).scored}
          confidence={scoredFor(school, answers).confidence}
          onRestart={() => {}}
          onNavigate={() => {}}
        />,
      );
      const labels = getAllByTestId("result-action").map((el) => el.textContent);
      cleanup();
      return labels.join(" | ");
    };

    // на любом балле видны профессии результата, а не кнопки диапазона
    for (const total of [22, 34, 52, 70, 90]) {
      const labels = labelsOf(total);
      expect(labels).not.toContain("галерее");
      expect(labels).not.toContain("Направления подготовки/ специальности");
    }
    // игра появляется там, где результат неопределённый
    expect(labelsOf(22)).toContain("экономическую игру");
  });
});

describe("профессия в результате", () => {
  it("при определённом результате называет одну профессию и ведёт в её карточку", () => {
    // Профиль бухгалтера: точность, правила и порядок — в «5», общение — в «1»
    const answers = answersForProfession(school, "accountant", "strong");
    const { scored, confidence } = scoredFor(school, answers);
    expect(scored[0].id).toBe("accountant");
    expect(confidence.determined).toBe(true);

    const result = scoreOrientationTest(school, answers, null);
    const onNavigate = vi.fn();
    const { getByTestId, queryByTestId } = render(
      <OrientationResultScreen
        test={school}
        result={result}
        scored={scored}
        confidence={confidence}
        onRestart={() => {}}
        onNavigate={onNavigate}
      />,
    );
    expect(getByTestId("best-profession-link").textContent).toContain(
      "Открыть карточку профессии",
    );
    expect(queryByTestId("result-undetermined")).toBeNull();
    expect(getByTestId("profession-top3")).toBeTruthy();

    fireEvent.click(getByTestId("best-profession-link"));
    expect(onNavigate).toHaveBeenCalledWith({
      kind: "profession",
      professionId: "accountant",
    });
  });

  it("при неопределённом результате не называет профессию, но оставляет топ-3", () => {
    const answers = answersOf(school, 3);
    const { scored, confidence } = scoredFor(school, answers);
    expect(confidence.determined).toBe(false);

    const result = scoreOrientationTest(school, answers, null);
    const { getByTestId, queryByTestId } = render(
      <OrientationResultScreen
        test={school}
        result={result}
        scored={scored}
        confidence={confidence}
        onRestart={() => {}}
        onNavigate={() => {}}
      />,
    );
    expect(queryByTestId("best-profession-link")).toBeNull();
    expect(getByTestId("result-undetermined").textContent).toContain(
      "Определить одну профессию пока нельзя",
    );
    expect(getByTestId("confidence-hint")).toBeTruthy();
    expect(getByTestId("profession-top3")).toBeTruthy();
    expect(getByTestId("profession-worst")).toBeTruthy();
    expect(getByTestId("profession-worst").textContent).toContain(
      "Менее всего совпадает с ответами",
    );
  });
});

describe("OrientationTestPage", () => {
  it("проводит по вопросам подряд и показывает результат", () => {
    const { getByTestId, getAllByTestId } = render(
      <OrientationTestPage test={school} onExit={() => {}} onNavigate={() => {}} />,
    );

    // экран введения
    expect(getByTestId("next-btn").textContent).toContain(
      "Проверить, подходят ли вам экономические специальности",
    );
    fireEvent.click(getByTestId("next-btn"));

    // сразу первый вопрос — отдельного экрана блока нет
    expect(getAllByTestId("answer-option")).toHaveLength(5);

    // отвечаем на всё и доходим до результата
    for (let i = 0; i < 20; i++) {
      fireEvent.click(getAllByTestId("answer-option")[0]);
      fireEvent.click(getByTestId("next-btn"));
    }

    // блок задач можно пропустить
    expect(getByTestId("skip-tasks-btn")).toBeTruthy();
    fireEvent.click(getByTestId("skip-tasks-btn"));
    expect(getByTestId("result-screen")).toBeTruthy();
    expect(getByTestId("profession-top3")).toBeTruthy();
  });

  it("на первом вопросе есть тихая подпись блока без слова «Блок», дальше её нет", () => {
    const { getAllByTestId, getByTestId, queryByText } = render(
      <OrientationTestPage test={school} onExit={() => {}} onNavigate={() => {}} />,
    );
    fireEvent.click(getByTestId("next-btn"));
    expect(queryByText(/Блок/)).toBeNull();
    expect(queryByText(/Интерес к делу/)).toBeTruthy();
    fireEvent.click(getAllByTestId("answer-option")[0]);
    fireEvent.click(getByTestId("next-btn"));
    expect(queryByText(/Интерес к делу/)).toBeNull();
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
