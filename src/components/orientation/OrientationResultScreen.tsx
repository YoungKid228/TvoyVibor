import {
  CONFIDENCE_HINTS,
  type OrientationResult,
  type ResultConfidence,
  type ScoredProfession,
} from "../../lib/orientationScoring";
import professionsData from "../../data/professions.json";
import programsData from "../../data/programs.json";
import type {
  EndingTarget,
  OrientationTest,
} from "../../types/orientation";
import PixelButton from "../PixelButton";
import PixelCard from "../PixelCard";
import SpecialText from "../SpecialText";

/** Профессия → программа, по которой её готовят */
const PROFESSION_PROGRAM = new Map(
  (professionsData as { id: string; programId: string }[]).map((p) => [
    p.id,
    p.programId,
  ]),
);

/** id программы → её название и уровень */
const PROGRAM_TITLE = new Map(
  (programsData as { id: string; title: string; level: string }[]).map((p) => [
    p.id,
    `${p.title} · ${p.level}`,
  ]),
);

/**
 * Временно скрываем блок «Результат по блокам» на экране результата:
 * суммы по блокам пока не показываем ни при каких раскладах ответов.
 * Вернуть блок — переключить флаг в true.
 */
const SHOW_BLOCK_SCORES = false;

type Props = {
  test: OrientationTest;
  result: OrientationResult;
  /** Профессии, отсортированные по проценту совпадения */
  scored: ScoredProfession[];
  /** Определён ли результат: определяет формулировки на экране */
  confidence: ResultConfidence;
  onRestart: () => void;
  /** Переход по кнопке экрана окончания */
  onNavigate: (target: EndingTarget) => void;
};

export default function OrientationResultScreen({
  test,
  result,
  scored,
  confidence,
  onRestart,
  onNavigate,
}: Props) {
  const determined = confidence.determined;
  const hint = confidence.reason ? CONFIDENCE_HINTS[confidence.reason] : null;
  const best = scored[0];
  const top = scored.slice(0, 3);
  const worst = scored[scored.length - 1];
  /**
   * Игру предлагаем, когда ответы ничего не различают: она помогает
   * почувствовать профессию на практике. Решение — по результату
   * теста, а не по одному диапазону баллов.
   */
  const showGame = !determined;

  return (
    <section data-testid="result-screen" aria-label="Результат теста">
      <SpecialText className="mb-1 text-2xl font-bold sm:text-3xl">
        Твой результат
      </SpecialText>
      <p className="mb-6 text-sm text-stone-500">
        Ориентировочный инструмент, а не диагноз и не гарантия успеха.
      </p>

      {/* Профессия: одна наиболее подходящая — или честное «определить нельзя» */}
      <div className="mb-4">
        {determined && best ? (
          <PixelCard>
            <p className="text-sm font-medium text-stone-700">
              Наиболее подходит
            </p>
            <p className="mt-1 text-2xl font-bold">{best.title}</p>
            <p className="mt-1 text-sm text-stone-600">
              Совпадение с ответами: {best.percent}%
            </p>
            <PixelButton
              type="button"
              variant="primary"
              data-testid="best-profession-link"
              onClick={() =>
                onNavigate({ kind: "profession", professionId: best.id })
              }
              className="mt-3 min-h-11 px-4 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              Открыть карточку профессии
            </PixelButton>
          </PixelCard>
        ) : (
          <PixelCard bg="#ffead6">
            <p
              data-testid="result-undetermined"
              className="text-base font-bold text-amber-900"
            >
              Определить одну профессию пока нельзя
            </p>
            {hint && (
              <p
                data-testid="confidence-hint"
                className="mt-1 text-sm text-amber-900/80"
              >
                {hint}
              </p>
            )}
          </PixelCard>
        )}
      </div>

      {/* Топ-3 профессий по ответам — сразу переходы по каждой из них */}
      {top.length > 0 && (
        <div className="mb-6" data-testid="result-actions">
          <h3 className="mb-2 text-base font-medium text-stone-700">
            Топ-3 профессий по ответам
          </h3>
          <ul data-testid="profession-top3" className="flex flex-col gap-2">
            {top.map((profession, index) => {
              const programId = PROFESSION_PROGRAM.get(profession.id);
              const programTitle = programId
                ? PROGRAM_TITLE.get(programId)
                : undefined;
              return (
                <li key={profession.id}>
                  <PixelButton
                    type="button"
                    variant={index === 0 ? "primary" : "neutral"}
                    data-testid="result-action"
                    onClick={() =>
                      programId
                        ? onNavigate({ kind: "program", programId })
                        : onNavigate({
                            kind: "profession",
                            professionId: profession.id,
                          })
                    }
                    className="w-full min-h-11 px-4 text-left font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
                  >
                    <span className="flex w-full items-baseline justify-between gap-3">
                      <span>
                        {index + 1}. {profession.title}
                      </span>
                      <span className="text-sm tabular-nums opacity-80">
                        {profession.percent}%
                      </span>
                    </span>
                    {programTitle && (
                      <span className="mt-0.5 block text-xs font-normal opacity-80">
                        Программа: {programTitle}
                      </span>
                    )}
                  </PixelButton>
                </li>
              );
            })}
          </ul>
          {worst && (
            <p
              data-testid="profession-worst"
              className="mt-2 text-xs text-stone-500"
            >
              {determined
                ? `Наименее подходит сейчас: ${worst.title} · ${worst.percent}%`
                : `Менее всего совпадает с ответами: ${worst.title} · ${worst.percent}%`}
            </p>
          )}
          {/* Игра — запасной шаг, когда ответы ничего не различают */}
          {showGame && (
            <PixelButton
              type="button"
              variant="neutral"
              data-testid="result-action"
              onClick={() => onNavigate({ kind: "game" })}
              className="mt-2 w-full min-h-11 px-4 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              Попробовать экономическую игру
            </PixelButton>
          )}
        </div>
      )}

      {/* Результат по блокам — пока скрыт */}
      {SHOW_BLOCK_SCORES && (
        <>
          <h3 className="mb-2 text-base font-medium text-stone-700">
            Результат по блокам
          </h3>
          <ul className="mb-6 flex flex-col gap-2">
            {result.blockScores.map((block) => (
              <li
                key={block.blockId}
                className="rounded-lg border border-stone-200 bg-white p-3"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium">{block.title}</span>
                  <span className="text-sm tabular-nums text-stone-600">
                    {block.sum} из {block.max} · {block.percent}%
                  </span>
                </div>
                <div
                  className="mt-2 h-2 w-full overflow-hidden rounded bg-stone-200"
                  role="presentation"
                >
                  <div
                    className="h-full bg-orange-500"
                    style={{
                      width: `${Math.min(100, Math.max(0, block.percent))}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Профиль по блокам */}
      {result.profile && (
        <div className="mb-6">
          <PixelCard bg="#ffead6">
            <p className="text-sm font-medium text-amber-900">
              {result.profile.meaning}
            </p>
            <p className="mt-1 text-sm text-amber-900/80">
              {result.profile.recommendation}
            </p>
          </PixelCard>
        </div>
      )}

      {/* Вывод по задачам */}
      {result.taskCorrect != null && result.taskVerdict && (
        <div className="mb-6">
          <PixelCard>
            <p className="text-sm font-medium text-stone-700">
              Проверка по математике: {result.taskCorrect} из{" "}
              {test.tasks.items.length}
            </p>
            <p className="mt-1 text-sm text-stone-600">
              {result.taskVerdict.verdict}
            </p>
          </PixelCard>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <PixelButton
          type="button"
          variant="neutral"
          data-testid="directions-btn"
          onClick={() => onNavigate({ kind: "directions" })}
          className="min-h-11 px-6 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
        >
          Направления подготовки/ специальности
        </PixelButton>
        <PixelButton
          type="button"
          variant="primary"
          data-testid="restart-btn"
          onClick={onRestart}
          className="min-h-11 px-6 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
        >
          Пройти заново
        </PixelButton>
      </div>
    </section>
  );
}
