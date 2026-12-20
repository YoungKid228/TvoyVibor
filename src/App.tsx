import { useCallback, useEffect, useState } from "react";
import AppShell from "./components/AppShell";
import InstallGate from "./components/InstallGate";
import PixelButton from "./components/PixelButton";
import professionsData from "./data/professions.json";
import orientationTestsData from "./data/orientation-tests.json";
import directionsData from "./data/directions.json";
import programsData from "./data/programs.json";
import professionDetailsData from "./data/professionDetails.json";
import type {
  Direction,
  Profession,
  ProfessionDetail,
  Program,
} from "./types/test";
import type { EndingTarget, OrientationTest } from "./types/orientation";
import HomePage from "./pages/HomePage";
import OrientationTestPage from "./pages/OrientationTestPage";
import ClubPage from "./pages/ClubPage";
import GalleryPage from "./pages/GalleryPage";
import ProfessionPage from "./pages/ProfessionPage";
import DirectionsPage from "./pages/DirectionsPage";
import ProgramPage from "./pages/ProgramPage";
import ChineseProgramPage from "./pages/ChineseProgramPage";

import BudgetGamePage from "./budget/pages/BudgetGamePage";
import { GameProvider } from "./budget/state/BudgetGameContext";

const professions = professionsData as Profession[];
const directions = directionsData as Direction[];
const programs = programsData as Program[];
const professionDetails = professionDetailsData as Record<string, ProfessionDetail>;
const { tests } = orientationTestsData as unknown as {
  tests: OrientationTest[];
};

type View =
  | { name: "home" }
  | { name: "test"; testId: string }
  | { name: "club" }
  | { name: "gallery" }
  | { name: "profession"; professionId: string }
  | { name: "directions" }
  | { name: "program"; programId: string; profileName?: string }
  | { name: "game" };

const navItems: { key: View["name"]; label: string; activeFor: string[] }[] = [
  { key: "home", label: "Тесты", activeFor: ["home", "test"] },
  { key: "gallery", label: "Галерея профессий", activeFor: ["gallery", "profession"] },
  { key: "directions", label: "Направления подготовки/ специальности", activeFor: ["directions", "program"] },
  { key: "club", label: "Клуб", activeFor: ["club"] },
  { key: "game", label: "Игра", activeFor: ["game"] },
];

function activeSection(view: View): string {
  return navItems.find((item) => item.activeFor.includes(view.name))?.key ?? "home";
}

export default function App() {
  const [view, setView] = useState<View>({ name: "home" });
  /* Китайская версия: доступна только страница программы «Электронная коммерция» */
  const [lang, setLang] = useState<"ru" | "zh">("ru");
  /* Переключение языка работает как «Продолжить в браузере»: гейт установки
     закрывается и больше не появляется в этой сессии */
  const [installDismissed, setInstallDismissed] = useState(false);
  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === "ru" ? "zh" : "ru"));
    setInstallDismissed(true);
    setView({ name: "home" });
  }, []);
  /* Игра во время прохождения дня занимает весь экран: шапка приложения
     и навигация по разделам убираются. Возврат — кнопка «В меню» в игре. */
  const [immersive, setImmersive] = useState(false);
  const handleImmersive = useCallback((value: boolean) => {
    setImmersive(value);
  }, []);

  /* При переходе на другой экран страница открывается сверху,
     а не с позиции прокрутки предыдущего */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (view.name !== "game") setImmersive(false);
  }, [view]);

  /* Китайская версия: доступна только страница программы «Электронная коммерция».
     Остальные разделы приложения не переводятся и китайцам не показываются. */
  if (lang === "zh") {
    return (
      <AppShell lang={lang} onToggleLang={toggleLang}>
        <InstallGate dismiss={installDismissed}>
          <ChineseProgramPage />
        </InstallGate>
      </AppShell>
    );
  }

  return (
    <AppShell immersive={immersive} lang={lang} onToggleLang={toggleLang}>
      <InstallGate dismiss={installDismissed}>
        <nav
          aria-label="Разделы"
          className={
            immersive
              ? "hidden"
              : "mb-6 flex flex-wrap gap-3 rounded-xl border border-stone-200 bg-white p-1"
          }
        >
          {navItems.map((item) => {
            const active = activeSection(view) === item.key;
            return (
              <PixelButton
                key={item.key}
                type="button"
                variant={active ? "primary" : "neutral"}
                aria-current={active ? "page" : undefined}
                onClick={() => setView({ name: item.key } as View)}
                style={{ margin: 0 }}
                className="min-h-11 flex-1 basis-[calc(50%_-_0.5rem)] px-3 text-sm font-medium sm:basis-[calc(33.333%_-_0.667rem)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
              >
                {item.label}
              </PixelButton>
            );
          })}
        </nav>
      {view.name === "home" && (
        <HomePage
          tests={tests}
          directions={directions}
          onSelect={(testId) => setView({ name: "test", testId })}
        />
      )}
      {view.name === "test" && (() => {
        const test = tests.find((t) => t.id === view.testId);
        if (!test) {
          return (
            <p className="text-stone-600">
              Тест не найден.{" "}
              <button
                type="button"
                onClick={() => setView({ name: "home" })}
                className="text-orange-700 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
              >
                На главную
              </button>
            </p>
          );
        }
        return (
          <OrientationTestPage
            key={test.id}
            test={test}
            onExit={() => setView({ name: "home" })}
            onNavigate={(target: EndingTarget) => {
              switch (target.kind) {
                case "directions":
                  setView({ name: "directions" });
                  break;
                case "gallery":
                  setView({ name: "gallery" });
                  break;
                case "game":
                  setView({ name: "game" });
                  break;
                case "program":
                  setView({
                    name: "program",
                    programId: target.programId,
                    profileName: target.profileName,
                  });
                  break;
                case "profession":
                  setView({
                    name: "profession",
                    professionId: target.professionId,
                  });
                  break;
              }
            }}
          />
        );
      })()}
      {view.name === "club" && <ClubPage />}
      {/* Основная игра — «Белка Соломон». Пиксель-раннер (GamePage) оставлен
          в проекте как заглушка и отключён: включается обратно заменой тега
          ниже на <GamePage />. */}
      {view.name === "game" && (
        <GameProvider>
          <BudgetGamePage onImmersiveChange={handleImmersive} />
        </GameProvider>
      )}
      {view.name === "gallery" && (
        <GalleryPage
          professions={professions}
          programs={programs}
          onOpenProfession={(professionId) =>
            setView({ name: "profession", professionId })
          }
        />
      )}
      {view.name === "profession" && (
        <ProfessionPage
          profession={professions.find((p) => p.id === view.professionId)}
          detail={professionDetails[view.professionId]}
          program={programs.find(
            (pr) =>
              pr.id ===
              professions.find((p) => p.id === view.professionId)?.programId,
          )}
          relatedPrograms={(professionDetails[view.professionId]
            ?.relatedPrograms ?? [])
            .map((id) => programs.find((pr) => pr.id === id))
            .filter((pr): pr is Program => Boolean(pr))}
          onBack={() => setView({ name: "gallery" })}
          onOpenProgram={(programId) => setView({ name: "program", programId })}
        />
      )}
      {view.name === "directions" && (
        <DirectionsPage
          programs={programs}
          professions={professions}
          onOpenProgram={(programId, profileName) =>
            setView({ name: "program", programId, profileName })
          }
        />
      )}
      {view.name === "program" && (
      <ProgramPage
        program={programs.find((pr) => pr.id === view.programId)}
        professions={professions}
        profileName={view.profileName}
        onBack={() => setView({ name: "directions" })}
        onOpenProfession={(professionId) =>
          setView({ name: "profession", professionId })
        }
        onSelectProfile={(profileName) =>
          setView({ name: "program", programId: view.programId, profileName })
        }
      />
      )}
    </InstallGate>
    </AppShell>
  );
}
