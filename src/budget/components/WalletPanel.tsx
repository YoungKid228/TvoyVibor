import PixelButton from "../../components/PixelButton";
import type { DayLogEntry, SpendCategory } from "../core/types";

/**
 * Панель кошелька: свободные деньги, подушка безопасности и общий баланс.
 *
 * Итоговый баланс = кошелёк + подушка — именно он попадает в шкалу оценки.
 *
 * Панель живёт в шторке на телефоне, поэтому три суммы стоят в одну строку:
 * отдельными блоками они не помещались и съедали место карточек действий.
 *
 * Здесь же — журнал прошедших дней: сколько потрачено и на что, как
 * изменились шкалы. Раньше он висел под карточками в шторке и занимал место,
 * которого нужно действиям; в кошельке он по делу: сюда и смотрят, когда
 * хотят понять, куда ушли деньги.
 */

/** Статьи расходов в порядке, в котором их читают. */
const CATEGORY_ORDER: SpendCategory[] = [
  "обязательные",
  "быт",
  "развлечения",
  "покупки",
  "подарки",
  "телефон",
  "накопления",
];

type Props = {
  cash: number;
  savings: number;
  income: number;
  expenses: number;
  /** Журнал прошедших дней. */
  log: DayLogEntry[];
  /** Текущий день: по нему решается заголовок журнала. */
  day: number;
  /** Заметки текущего дня: видны в журнале сразу, до сна. */
  dayNotes: string[];
  onSave: (amount: number) => void;
  onWithdraw: (amount: number) => void;
};

const SAVE_OPTIONS = [0, 2000, 4000];
const WITHDRAW_OPTIONS = [2000, 4000, 8000];

export default function WalletPanel({
  cash,
  savings,
  income,
  expenses,
  log,
  day,
  dayNotes,
  onSave,
  onWithdraw,
}: Props) {
  const balance = cash + savings;
  const inDebt = cash < 0;

  return (
    <section aria-label="Кошелёк" className="flex flex-col gap-3">
      <div className="rounded-xl border border-stone-300 bg-white p-2.5 shadow-[3px_3px_0_#d6d3d1]">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] text-stone-500">Кошелёк</div>
          <div
            className={`font-mono text-base font-bold tabular-nums ${inDebt ? "text-red-700" : "text-stone-900"}`}
          >
            {cash.toLocaleString("ru-RU")} ₽
          </div>
          {inDebt && (
            <div className="text-[10px] font-medium text-red-700">
              Долг {Math.abs(cash).toLocaleString("ru-RU")} ₽
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] text-stone-500">Подушка</div>
          <div className="font-mono text-base font-bold tabular-nums text-stone-900">
            {savings.toLocaleString("ru-RU")} ₽
          </div>
          {savings >= 4000 && (
            <div className="text-[10px] text-emerald-700">
              +1 настроения в день
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] text-stone-500">Итог</div>
          <div className="font-mono text-base font-bold tabular-nums text-orange-700">
            {balance.toLocaleString("ru-RU")} ₽
          </div>
          <div className="text-[10px] text-stone-500">
            расход: {expenses.toLocaleString("ru-RU")} ₽
          </div>
        </div>
      </div>

      {/* Заработка в игре нет, поэтому доход всегда нулевой и показывать
          его рядом с суммами незачем. */}
      {income !== 0 && (
        <div className="text-[11px] text-stone-500">
          доход: {income.toLocaleString("ru-RU")} ₽
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-2 border-t border-stone-200 pt-2">
        <div>
          <div className="mb-1 text-[11px] font-medium text-stone-600">
            Отложить в подушку
          </div>
          <div className="flex flex-wrap gap-1">
            {SAVE_OPTIONS.map((amount) => (
              <PixelButton
                key={`save-${amount}`}
                type="button"
                onClick={() => onSave(amount)}
                disabled={amount === 0 || cash < amount}
                className="min-h-11 px-2 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
              >
                {amount === 0 ? "ничего" : `${amount.toLocaleString("ru-RU")} ₽`}
              </PixelButton>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 text-[11px] font-medium text-stone-600">
            Снять из подушки
          </div>
          <div className="flex flex-wrap gap-1">
            {WITHDRAW_OPTIONS.map((amount) => (
              <PixelButton
                key={`withdraw-${amount}`}
                type="button"
                onClick={() => onWithdraw(amount)}
                disabled={savings < amount}
                className="min-h-11 px-2 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
              >
                {amount.toLocaleString("ru-RU")} ₽
              </PixelButton>
            ))}
          </div>
        </div>
      </div>
      </div>

      {/* Журнал прошедших дней: расходы по статьям и шкалы. */}
      <DayJournal log={log} day={day} dayNotes={dayNotes} />
    </section>
  );
}

/**
 * Журнал дней: сколько потрачено и на что, как изменились шкалы.
 *
 * Заголовок зависит от номера дня: в первый день одна запись — «Что было в
 * этот день», со второго их несколько — «Что было за эти дни».
 *
 * Показывает и прошедшие дни (log), и заметки текущего дня: отказ от
 * платежей, например, случается сегодня — игрок должен увидеть его сразу,
 * а не после сна.
 */
function DayJournal({
  log,
  day,
  dayNotes,
}: {
  log: DayLogEntry[];
  day: number;
  dayNotes: string[];
}) {
  // Записи идут по порядку дней; игрок читает сверху вниз.
  const entries = [...log].reverse();
  const title = day > 1 ? "Что было за эти дни" : "Что было в этот день";
  const hasToday = dayNotes.length > 0;

  if (entries.length === 0 && !hasToday) {
    return (
      <details className="rounded-xl border border-stone-300 bg-white p-3 text-sm">
        <summary className="cursor-pointer font-medium text-stone-700">
          {title}
        </summary>
        <p className="mt-2 text-stone-600">
          Пока пусто: журнал появится после первого дня. Там будет видно,
          сколько потрачено и на что.
        </p>
      </details>
    );
  }

  return (
    <details
      className="rounded-xl border border-stone-300 bg-white p-3 text-sm"
      open
    >
      <summary className="cursor-pointer font-medium text-stone-700">
        {title}
      </summary>
      <ul className="mt-2 flex flex-col gap-3">
        {hasToday && (
          <li>
            <div className="font-medium text-stone-900">
              День {day} — идёт сейчас
            </div>
            <ul className="mt-0.5 list-disc pl-4 text-xs text-stone-600">
              {dayNotes.map((note, index) => (
                <li key={`${note}-${index}`}>{note}</li>
              ))}
            </ul>
          </li>
        )}
        {entries.map((entry) => (
          <li key={entry.day}>
            <div className="font-medium text-stone-900">
              День {entry.day} — потрачено{" "}
              <span className="font-mono font-bold text-red-600">
                {sumSpent(entry.spentByCategory).toLocaleString("ru-RU")} ₽
              </span>
            </div>
            <ul className="mt-1 flex flex-col gap-0.5 text-xs text-stone-600">
              {CATEGORY_ORDER.filter(
                (category) => (entry.spentByCategory?.[category] ?? 0) > 0,
              ).map((category) => (
                <li key={category} className="flex justify-between gap-2">
                  <span>{category}</span>
                  <span className="font-mono">
                    {entry.spentByCategory[category].toLocaleString("ru-RU")} ₽
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-stone-600">
              настроение {entry.mood} · энергия {entry.energy} · сытость{" "}
              {entry.hunger} · чистота {entry.cleanliness}
            </p>
            {entry.actions.length > 0 && (
              <p className="mt-0.5 text-xs text-stone-500">
                {entry.actions.join("; ")}
              </p>
            )}
            {entry.notes.length > 0 && (
              <ul className="mt-0.5 list-disc pl-4 text-xs text-stone-500">
                {entry.notes.map((note, index) => (
                  <li key={`${note}-${index}`}>{note}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Сколько всего ушло за день. */
function sumSpent(byCategory: Record<SpendCategory, number>): number {
  return CATEGORY_ORDER.reduce(
    (sum, category) => sum + (byCategory?.[category] ?? 0),
    0,
  );
}
