import {
  CONFIDENCE_HINTS,
  type OrientationResult,
  type ResultConfidence,
  type ScoredProfession,
} from "../../lib/orientationScoring";
import type {
  EndingTarget,
  EndingTone,
  OrientationTest,
} from "../../types/orientation";
import PixelButton from "../PixelButton";
import PixelCard from "../PixelCard";
import SpecialText from "../SpecialText";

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

const toneStyles: Record<EndingTone, { card: string; badge: string }> = {
  success: {
    card: "border-emerald-300 bg-emerald-50",
    badge: "bg-emerald-600 text-white",
  },
  info: {
    card: "border-sky-300 bg-sky-50",
    badge: "bg-sky-700 text-white",
  },
  warning: {
    card: "border-amber-300 bg-amber-50",
    badge: "bg-amber-600 text-white",
  },
  neutral: {
    card: "border-stone-300 bg-stone-50",
    badge: "bg-stone-600 text-white",
  },
};

export default function OrientationResultScreen({
  test,
  result,
  scored,
  confidence,
  onRestart,
  onNavigate,
}: Props) {
  const { band } = result;
  const tone = toneStyles[band.tone];
  const determined = confidence.determined;
  const hint = confidence.reason ? CONFIDENCE_HINTS[confidence.reason] : null;
  const best = scored[0];
  const top = scored.slice(0, 3);
  const worst = scored[scored.length - 1];

  return (
    <section data-testid="result-screen" aria-label="Результат теста">
      <SpecialText className="mb-1 text-2xl font-bold sm:text-3xl">
        Твой результат
      </SpecialText>
      <p className="mb-6 text-sm text-stone-500">
        Это ориентировочный профориентационный инструмент, а не диагноз и не
        гарантия успеха. Ниже — и подходящая профессия, и результат по блокам:
        именно он показывает, что делать дальше.
      </p>

      {/* Профессия: одна наиболее подходящая — или честное «определить нельзя» */}
      <div className="mb-6">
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
          <PixelCard bg="#fef3c7">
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

      {/* Топ-3 профессий — виден в обоих режимах */}
      {top.length > 0 && (
        <div className="mb-6">
          <h3 className="mb-2 text-base font-medium text-stone-700">
            Топ-3 профессий по ответам
          </h3>
          <ul data-testid="profession-top3" className="flex flex-col gap-2">
            {top.map((profession, index) => (
              <li
                key={profession.id}
                className="flex items-baseline justify-between gap-3 rounded-lg border border-stone-200 bg-white p-3"
              >
                <span className="text-sm font-medium">
                  {index + 1}. {profession.title}
                </span>
                <span className="text-sm tabular-nums text-stone-600">
                  {profession.percent}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Наименее подходящая профессия */}
      {worst && (
        <div className="mb-6">
          <PixelCard>
            <p className="text-sm font-medium text-stone-700">
              {determined
                ? "Наименее подходит сейчас"
                : "Менее всего совпадает с ответами"}
            </p>
            <p
              data-testid="profession-worst"
              className="mt-1 text-sm text-stone-600"
            >
              {worst.title} · {worst.percent}%
            </p>
          </PixelCard>
        </div>
      )}

      {/* Экран окончания — свой для каждого диапазона балла */}
      <div
        data-testid="result-ending"
        className={`mb-6 rounded-xl border-2 p-4 ${tone.card}`}
      >
        <span
          className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${tone.badge}`}
        >
          {band.range}
        </span>
        <h2 className="mt-2 text-xl font-bold leading-snug">
          {band.ending.headline}
        </h2>
        <p className="mt-2 text-sm text-stone-700">{band.ending.text}</p>

        <div className="mt-4 flex flex-col gap-2">
          {band.ending.actions.map((action, index) => (
            <PixelButton
              key={action.label}
              type="button"
              variant={index === 0 ? "primary" : "neutral"}
              data-testid="result-action"
              onClick={() => onNavigate(action.target)}
              className="min-h-11 px-4 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              {action.label}
            </PixelButton>
          ))}
        </div>
      </div>

      {/* Общий балл */}
      <div className="mb-6">
        <PixelCard>
          <p className="text-sm font-medium text-stone-700">
            {band.title}: {band.meaning}
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums">
            {result.total}
            <span className="ml-1 text-base font-normal text-stone-500">
              из {result.totalMax}
              {test.showPercent && ` · ${result.percent}%`}
            </span>
          </p>
          <p className="mt-2 text-sm text-stone-600">{band.action}</p>
        </PixelCard>
      </div>

      {/* Результат по блокам */}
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
                style={{ width: `${Math.min(100, Math.max(0, block.percent))}%` }}
              />
            </div>
          </li>
        ))}
      </ul>

      {/* Профиль по блокам */}
      {result.profile && (
        <div className="mb-6">
          <PixelCard bg="#fef3c7">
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

      {/* Что делать после теста */}
      <div className="mb-6">
        <PixelCard bg="#ffedd5">
          <p className="text-sm font-medium text-orange-800">
            {test.afterTest.title}
          </p>
          <p className="mt-1 text-sm text-orange-900/80">{test.afterTest.text}</p>
        </PixelCard>
      </div>

      <PixelButton
        type="button"
        variant="primary"
        data-testid="restart-btn"
        onClick={onRestart}
        className="block min-h-11 px-6 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
      >
        Пройти заново
      </PixelButton>
    </section>
  );
}
