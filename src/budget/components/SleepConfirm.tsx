import PixelButton from "../../components/PixelButton";

/**
 * Подтверждение сна.
 *
 * Сон закрывает день, поэтому подтверждение нужно всегда. Но предупреждение
 * «Спать так рано?» появляется только когда игрок не развлёкся и не поел:
 * если и то и другое сделано, день прожиты, и лишний вопрос мешает.
 */
type Props = {
  /** Сколько минут до конца дня осталось. */
  minutesLeft: number;
  /** Были ли сегодня развлечения. */
  hadFun: boolean;
  /** Были ли сегодня два приёма пищи. */
  ateEnough: boolean;
  /** Подтверждение: игрок всё-таки хочет поспать. */
  onConfirm: () => void;
  /** Отмена: день продолжается. */
  onCancel: () => void;
};

/** Порог, после которого игрока предупреждают: времени ещё много. */
const MANY_MINUTES = 90;

export default function SleepConfirm({
  minutesLeft,
  hadFun,
  ateEnough,
  onConfirm,
  onCancel,
}: Props) {
  const hours = Math.floor(minutesLeft / 60);
  const minutes = minutesLeft % 60;
  const left = hours > 0 ? `${hours} ч ${minutes} мин` : `${minutes} мин`;
  const tooEarly = minutesLeft >= MANY_MINUTES && (!hadFun || !ateEnough);

  return (
    <section
      role="dialog"
      aria-label="Подтверждение сна"
      className="rounded-xl border-2 border-indigo-300 bg-indigo-50 p-4 shadow-[3px_3px_0_#586979]"
    >
      <h3 className="text-lg font-bold text-stone-900">
        {tooEarly ? "Спать так рано?" : "Закончить день сном?"}
      </h3>
      {tooEarly ? (
        <p className="mt-1 text-sm text-stone-700">
          Вы — Соломон, и вы можете ещё много чего сделать: осталось{" "}
          <span className="font-bold">{left}</span>.{" "}
          {!hadFun && !ateEnough
            ? "Вы ещё не развлеклись и не поели — если ляжете спать сейчас, день пройдёт зря."
            : !hadFun
              ? "Вы ещё не развлеклись — без этого Соломон заскучает."
              : "Вы ещё не поели — Соломон будет голоден."}
        </p>
      ) : (
        <p className="mt-1 text-sm text-stone-700">
          Осталось <span className="font-bold">{left}</span>. Сон вернёт силы,
          но опустит сытость — поесть придётся завтра утром.
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <PixelButton
          type="button"
          variant="primary"
          onClick={onConfirm}
          className="min-h-11 px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
        >
          {tooEarly ? "Всё равно поспать" : "Да, поспать"}
        </PixelButton>
        <PixelButton
          type="button"
          onClick={onCancel}
          className="min-h-11 px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
        >
          Ещё поработать
        </PixelButton>
      </div>
    </section>
  );
}
