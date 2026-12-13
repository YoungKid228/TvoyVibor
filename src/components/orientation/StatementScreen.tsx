import { SCALE_LABELS, SCALE_VALUES, type ScaleValue } from "../../types/orientation";
import PixelButton from "../PixelButton";

type Props = {
  statementText: string;
  note?: string;
  /** Номер утверждения внутри всего теста */
  index: number;
  total: number;
  /** Подпись группы вопросов (название блока) — только на первом вопросе */
  caption?: string;
  selected: ScaleValue | null;
  onAnswer: (value: ScaleValue) => void;
  onNext: () => void;
  onBack: () => void;
  canGoBack: boolean;
};

const optionStyles =
  "flex min-h-11 w-full items-center rounded-xl border-2 p-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 motion-safe:transition-colors";

export default function StatementScreen({
  statementText,
  note,
  index,
  total,
  caption,
  selected,
  onAnswer,
  onNext,
  onBack,
  canGoBack,
}: Props) {
  return (
    <section aria-label={`Вопрос ${index + 1} из ${total}`}>
      <p className="mb-2 text-sm text-stone-500">
        Вопрос {index + 1} из {total}
        {caption && <span className="text-stone-400"> · {caption}</span>}
      </p>
      <h2 className="mb-4 text-lg font-medium leading-snug">
        {statementText}
        {note && (
          <span className="ml-2 rounded bg-stone-100 px-1.5 py-0.5 text-xs font-normal text-stone-600">
            {note}
          </span>
        )}
      </h2>

      <p className="mb-2 text-xs text-stone-500">
        Оцени по шкале от 1 («совсем не про меня») до 5 («точно про меня»)
      </p>
      <div className="flex flex-col gap-2">
        {SCALE_VALUES.map((value) => {
          const isSelected = selected === value;
          return (
            <button
              key={value}
              type="button"
              data-testid="answer-option"
              aria-pressed={isSelected}
              onClick={() => onAnswer(value)}
              className={`${optionStyles} ${
                isSelected
                  ? "border-orange-600 bg-orange-100 font-medium shadow-[2px_2px_0_0_#e35f00]"
                  : "border-stone-300 bg-white hover:border-orange-400 hover:bg-orange-50"
              }`}
            >
              <span
                aria-hidden="true"
                className={`mr-3 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-medium tabular-nums ${
                  isSelected
                    ? "border-orange-600 bg-orange-600 text-white"
                    : "border-stone-400 text-stone-600"
                }`}
              >
                {value}
              </span>
              {SCALE_LABELS[value]}
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <PixelButton
          type="button"
          data-testid="back-btn"
          onClick={onBack}
          disabled={!canGoBack}
          className="min-h-11 px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Назад
        </PixelButton>
        <PixelButton
          type="button"
          variant="primary"
          data-testid="next-btn"
          onClick={onNext}
          disabled={selected == null}
          className="min-h-11 px-6 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {index + 1 === total ? "К задачам" : "Далее"}
        </PixelButton>
      </div>
    </section>
  );
}
