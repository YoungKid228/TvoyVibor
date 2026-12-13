import type { Scales } from "../core/types";
import Icon from "./Icon";

/**
 * Панель шкал (HUD) — три шкалы.
 *
 * Настроение общее у игрока и Соломона: счастье здесь одно.
 * Шкала настроения помечена — это главная шкала игры.
 */

type ScaleKey = keyof Scales;

type ScaleDef = {
  key: ScaleKey;
  label: string;
  /** Короткая подпись для плитки HUD: места на шесть шкал в ряд мало. */
  short: string;
  hint: string;
  /** Цвет заливки. */
  color: string;
  /** Основная ли шкала. */
  primary?: boolean;
  /** Путь к иконке. */
  icon: string;
  /**
   * Иконка, зависящая от значения шкалы. Нужна настроению Соломона:
   * чем он довольнее, тем «теплее» сердечко.
   */
  iconByValue?: (value: number) => string;
};

const SCALES: ScaleDef[] = [
  {
    key: "mood",
    label: "Настроение",
    short: "Настр.",
    hint: "Шкала счастья: чем выше, тем больше сил на день.",
    color: "#ff8c1c",
    primary: true,
    icon: "ui/mood",
    // Сердечко теплеет вместе с настроением.
    iconByValue: (v) => (v >= 85 ? "ui/heart-3" : v >= 67 ? "ui/heart-2" : "ui/heart-1"),
  },
  {
    key: "energy",
    label: "Энергия",
    short: "Энерг.",
    hint: "Хватит ли сил на смену. Восстанавливается сном.",
    color: "#586979",
    icon: "ui/energy",
  },
  {
    key: "hunger",
    label: "Сытость",
    short: "Сытость",
    hint: "Падает каждый день. Лечится продуктами и кафе.",
    color: "#ff9e40",
    icon: "ui/hunger",
  },
];

type Props = {
  scales: Scales;
};

export default function ScalePanel({ scales }: Props) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {SCALES.map((scale) => (
        <ScaleBar
          key={scale.key}
          def={scale}
          value={scales[scale.key]}
        />
      ))}
    </div>
  );
}

function ScaleBar({ def, value }: { def: ScaleDef; value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className="rounded-lg border border-stone-300 bg-white p-1.5 shadow-[0_2px_0_rgba(47,35,43,0.18)]"
      title={def.hint}
    >
      {/* Иконка и значение — в одну строку, подпись — под ними: на узком
          телефоне четыре карточки в ряд, и подпись в одну строку с числом
          обрезалась. */}
      <div className="flex items-center justify-between gap-1">
        <Icon
          name={def.iconByValue ? def.iconByValue(clamped) : def.icon}
          alt=""
          size={16}
          className="flex-shrink-0"
        />
        <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-stone-800">
          {clamped}
        </span>
      </div>
      <div
        className={`truncate text-[10px] leading-tight ${
          def.primary ? "font-bold text-orange-700" : "text-stone-600"
        }`}
      >
        {def.short}
      </div>
      <div
        className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-stone-200"
        role="progressbar"
        aria-label={def.label}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full"
          style={{ width: `${clamped}%`, backgroundColor: def.color }}
        />
      </div>
    </div>
  );
}
