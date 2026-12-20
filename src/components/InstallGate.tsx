import { useEffect, useState } from "react";
import {
  canPromptInstall,
  isStandalone,
  promptInstall,
  subscribeToInstallPrompt,
} from "../lib/pwa";
import solomonGif from "../assets/squirrel_Solomon.gif";
import PixelButton from "./PixelButton";
import PixelCard from "./PixelCard";

const instructions: Record<string, string> = {
  Android:
    "Откройте меню браузера (⋮) и выберите «Установить приложение» / «Добавить на главный экран».",
  iOS: "В Safari нажмите кнопку «Поделиться» и выберите «На экран “Домой”».",
};

export default function InstallGate({
  children,
  dismiss = false,
}: {
  children: React.ReactNode;
  /** Пропустить гейт (как нажатие «Продолжить в браузере») */
  dismiss?: boolean;
}) {
  const [dismissed, setDismissed] = useState(false);
  const [installAvailable, setInstallAvailable] = useState(canPromptInstall);
  const [manualHintVisible, setManualHintVisible] = useState(false);

  useEffect(
    () => subscribeToInstallPrompt(() => setInstallAvailable(true)),
    [],
  );

  if (isStandalone() || dismissed || dismiss) return <>{children}</>;

  return (
    <section aria-label="Установка приложения" className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">Установите приложение</h2>
      <p className="text-sm text-stone-600">
        «Твой выбор» работает как приложение: устанавливается на устройство,
        открывается без браузерной панели и работает офлайн после первой
        загрузки.
      </p>

      <img
        src={solomonGif}
        alt="Соломон приветствует"
        width={128}
        height={128}
        className="mx-auto rounded-lg"
      />

      <div className="flex flex-col gap-3">
        {Object.entries(instructions).map(([platform, text]) => (
          <PixelCard key={platform}>
            <p className="text-sm font-medium">{platform}</p>
            <p className="mt-1 text-sm text-stone-600">{text}</p>
          </PixelCard>
        ))}
      </div>

      <PixelButton
        type="button"
        variant="primary"
        data-testid="install-app"
        onClick={() => {
          if (canPromptInstall()) {
            void promptInstall();
            return;
          }
          // нативный промпт недоступен (iOS, некоторые браузеры) —
          // показываем ручную инструкцию вместо ничего не делающей кнопки
          setManualHintVisible(true);
        }}
        className="min-h-11 px-6 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
      >
        Установить приложение
      </PixelButton>

      {manualHintVisible && !installAvailable && (
        <p className="text-sm text-stone-600" role="note">
          Автоматическая установка недоступна в этом браузере — установите
          вручную по инструкции для вашей платформы выше.
        </p>
      )}

      <PixelButton
        type="button"
        variant="neutral"
        data-testid="continue-in-browser"
        onClick={() => {
          setDismissed(true);
          // после скрытия гейта контент смещается вверх — возвращаем
          // прокрутку к началу страницы, иначе остаёмся «в глубине»
        requestAnimationFrame(() => window.scrollTo(0, 0));
        }}
        className="min-h-11 px-6 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
      >
        Продолжить в браузере
      </PixelButton>
    </section>
  );
}
