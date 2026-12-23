import PixelButton from "../../components/PixelButton";
import Icon from "./Icon";

/**
 * Уведомление о метели.
 *
 * Погода сама по себе не событие с выбором, но игрок обязан знать о ней до
 * того, как выберет дорогу: в метель пешком не дойдёшь, а такси дороже на
 * 100 ₽. Без уведомления игрок выбирал бы транспорт вслепую и узнавал бы
 * о метели только из заблокированной карточки.
 *
 * Показывается один раз в день снегопада — при подъёме.
 */
type Props = {
  /** Дорога, которой придётся ехать: такси в метель дороже. */
  taxiCost: number;
  /** Закрыть уведомление. */
  onClose: () => void;
};

export default function SnowNotice({ taxiCost, onClose }: Props) {
  return (
    <div
      role="dialog"
      aria-label="Метель"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
    >
      <div className="w-full max-w-sm rounded-xl border-2 border-sky-300 bg-sky-50 p-4 shadow-[4px_4px_0_#586979]">
        <div className="flex items-center gap-2">
          <Icon name="ui/event-blizzard-walk" alt="" size={32} className="flex-shrink-0" />
          <h2 className="text-lg font-bold text-sky-900">Метель!</h2>
        </div>
        <p className="mt-2 text-sm text-stone-700">
          Ночью завозило снегом. Пешком до пар Соломон не дойдёшь, а на
          автобусе не успеешь к началу пар — остаётся такси. В метель оно
          стоит вдвое дороже:{" "}
          <span className="font-mono font-bold text-red-600">
            {taxiCost.toLocaleString("ru-RU")} ₽
          </span>
          .
        </p>
        <div className="mt-3">
          <PixelButton
            type="button"
            onClick={onClose}
            className="w-full min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
          >
            Понятно
          </PixelButton>
        </div>
      </div>
    </div>
  );
}
