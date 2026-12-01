import type { TaskItem } from "../../types/orientation";
import PixelButton from "../PixelButton";

type Props = {
  task: TaskItem;
  index: number;
  total: number;
  selected: number | null;
  onAnswer: (optionIndex: number) => void;
  onNext: () => void;
  onBack: () => void;
  canGoBack: boolean;
};

const optionStyles =
  "flex min-h-11 w-full items-center rounded-xl border-2 p-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 motion-safe:transition-colors";

const optionLetters = ["A", "B", "C", "D"];

export default function TaskScreen({
  task,
  index,
  total,
  selected,
  onAnswer,
  onNext,
  onBack,
  canGoBack,
}: Props) {
  return (
    <section aria-label={`Задача ${index + 1} из ${total}`}>
      <p className="mb-2 text-sm text-stone-500">
        Задача {index + 1} из {total}
      </p>
      <h2 className="mb-4 text-lg font-medium leading-snug">{task.text}</h2>

      <div className="flex flex-col gap-2">
        {task.options.map((option, optionIndex) => {
          const isSelected = selected === optionIndex;
          return (
            <button
              key={option}
              type="button"
              data-testid="answer-option"
              aria-pressed={isSelected}
              onClick={() => onAnswer(optionIndex)}
              className={`${optionStyles} ${
                isSelected
                  ? "border-orange-600 bg-orange-100 font-medium shadow-[2px_2px_0_0_#9a3412]"
                  : "border-stone-300 bg-white hover:border-orange-400 hover:bg-orange-50"
              }`}
            >
              <span
                aria-hidden="true"
                className={`mr-3 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-medium ${
                  isSelected
                    ? "border-orange-600 bg-orange-600 text-white"
                    : "border-stone-400 text-stone-600"
                }`}
              >
                {optionLetters[optionIndex] ?? optionIndex + 1}
              </span>
              {option}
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
          {index + 1 === total ? "Получить результат" : "Далее"}
        </PixelButton>
      </div>
    </section>
  );
}
