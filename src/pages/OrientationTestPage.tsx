import { useMemo, useState } from "react";
import ProgressBar from "../components/ProgressBar";
import PixelButton from "../components/PixelButton";
import PixelCard from "../components/PixelCard";
import SpecialText from "../components/SpecialText";
import OrientationResultScreen from "../components/orientation/OrientationResultScreen";
import StatementScreen from "../components/orientation/StatementScreen";
import TaskScreen from "../components/orientation/TaskScreen";
import {
  getResultConfidence,
  scoreOrientationTest,
  scoreProfessions,
} from "../lib/orientationScoring";
import {
  clearOrientationProgress,
  loadOrientationProgress,
  saveOrientationProgress,
  type OrientationProgress,
} from "../lib/orientationStorage";
import type { EndingTarget, OrientationTest, ScaleValue } from "../types/orientation";

type Props = {
  test: OrientationTest;
  onExit: () => void;
  /** Переход по кнопке экрана окончания теста */
  onNavigate: (target: EndingTarget) => void;
};

type Stage = "intro" | "block" | "statements" | "tasksIntro" | "task" | "result";

function emptyProgress(testId: string): OrientationProgress {
  return {
    testId,
    answers: {},
    taskAnswers: {},
    blockIndex: 0,
    statementIndex: 0,
    taskIndex: 0,
    tasksDone: false,
    updatedAt: new Date().toISOString(),
  };
}

function stageFromProgress(p: OrientationProgress): Stage {
  if (p.tasksDone) return "result";
  if (Object.keys(p.taskAnswers).length > 0) return "task";
  if (p.statementIndex > 0) return "statements";
  return "block";
}

export default function OrientationTestPage({
  test,
  onExit,
  onNavigate,
}: Props) {
  const [progress, setProgress] = useState<OrientationProgress>(() => {
    const saved = loadOrientationProgress(test.id);
    return saved ?? emptyProgress(test.id);
  });
  const [stage, setStage] = useState<Stage>(() => {
    const saved = loadOrientationProgress(test.id);
    return saved == null ? "intro" : stageFromProgress(saved);
  });

  const totalStatements = useMemo(
    () => test.blocks.reduce((sum, b) => sum + b.statements.length, 0),
    [test],
  );

  /** Номер текущего утверждения в общей нумерации теста */
  const statementNumber = useMemo(() => {
    let offset = 0;
    for (let i = 0; i < progress.blockIndex; i++) {
      offset += test.blocks[i].statements.length;
    }
    return offset + progress.statementIndex;
  }, [progress.blockIndex, progress.statementIndex, test]);

  const block = test.blocks[progress.blockIndex];
  const statement = block?.statements[progress.statementIndex];
  const task = test.tasks.items[progress.taskIndex];

  /* ---------- Результат (считаем всегда, чтобы порядок хуков был стабилен) ---------- */
  const scored = useMemo(
    () => scoreProfessions(test, progress.answers),
    [test, progress.answers],
  );

  const result = useMemo(
    () =>
      scoreOrientationTest(
        test,
        progress.answers,
        progress.tasksDone && Object.keys(progress.taskAnswers).length > 0
          ? progress.taskAnswers
          : null,
      ),
    [test, progress.answers, progress.taskAnswers, progress.tasksDone],
  );

  const confidence = useMemo(
    () => getResultConfidence(scored, progress.answers, totalStatements),
    [scored, progress.answers, totalStatements],
  );

  const update = (patch: Partial<OrientationProgress>) => {
    setProgress((prev) => {
      const next = { ...prev, ...patch, updatedAt: new Date().toISOString() };
      saveOrientationProgress(next);
      return next;
    });
  };

  const finish = () => {
    // Прогресс не удаляем: результат должен восстанавливаться после перезагрузки.
    update({ tasksDone: true });
    setStage("result");
  };

  const restart = () => {
    clearOrientationProgress(test.id);
    setProgress(emptyProgress(test.id));
    setStage("intro");
  };

  /* ---------- Введение ---------- */
  if (stage === "intro") {
    return (
      <section aria-label={test.title}>
        <SpecialText className="mb-1 text-2xl font-bold sm:text-3xl">
          {test.title}
        </SpecialText>
        <p className="mb-2 text-sm text-stone-500">{test.subtitle}</p>
        <p className="mb-6 text-sm text-stone-500">Время: {test.duration}</p>

        <div className="mb-6 flex flex-col gap-3">
          {test.intro.map((paragraph) => (
            <p key={paragraph} className="text-sm leading-relaxed text-stone-700">
              {paragraph}
            </p>
          ))}
        </div>

        <div className="mb-6">
          <PixelCard>
            <p className="mb-2 text-sm font-medium text-stone-700">
              Как отвечать
            </p>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-stone-600">
              {test.howTo.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </PixelCard>
        </div>

        <div className="mb-6">
          <PixelCard bg="#ffedd5">
            <p className="text-sm text-orange-900">
              Тест состоит из {test.blocks.length} блоков:{" "}
              {test.blocks.map((b) => b.title.split(". ")[0]).join(", ")}, а
              затем — дополнительной проверки по математике (её можно
              пропустить).
            </p>
          </PixelCard>
        </div>

        <div className="flex items-center justify-between">
          <PixelButton
            type="button"
            data-testid="back-btn"
            onClick={onExit}
            className="min-h-11 px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
          >
            Выйти
          </PixelButton>
          <PixelButton
            type="button"
            variant="primary"
            data-testid="next-btn"
            onClick={() => setStage("block")}
            className="min-h-11 px-6 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
          >
            Начать тест
          </PixelButton>
        </div>
      </section>
    );
  }

  /* ---------- Экран блока ---------- */
  if (stage === "block" && block) {
    const min = block.statements.length;
    const max = block.statements.length * 5;
    return (
      <section aria-label={block.title}>
        <div className="mb-6">
          <ProgressBar
            current={progress.blockIndex + 1}
            total={test.blocks.length}
          />
        </div>
        <SpecialText className="mb-1 text-2xl font-bold sm:text-3xl">
          {block.title}
        </SpecialText>
        <div className="mb-6">
          <PixelCard>
            <p className="text-sm leading-relaxed text-stone-700">
              {block.measures}
            </p>
            <p className="mt-2 text-xs text-stone-500">
              {block.statements.length} утверждений · сумма блока от {min} до{" "}
              {max} баллов
            </p>
          </PixelCard>
        </div>

        <div className="flex items-center justify-between">
          <PixelButton
            type="button"
            data-testid="back-btn"
            onClick={() => {
              if (progress.blockIndex === 0) {
                setStage("intro");
                return;
              }
              update({ blockIndex: progress.blockIndex - 1, statementIndex: 0 });
            }}
            className="min-h-11 px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
          >
            Назад
          </PixelButton>
          <PixelButton
            type="button"
            variant="primary"
            data-testid="next-btn"
            onClick={() => setStage("statements")}
            className="min-h-11 px-6 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
          >
            Начать блок
          </PixelButton>
        </div>
      </section>
    );
  }

  /* ---------- Утверждения ---------- */
  if (stage === "statements" && statement && block) {
    const isLastStatement =
      progress.statementIndex === block.statements.length - 1;
    const isLastBlock = progress.blockIndex === test.blocks.length - 1;

    return (
      <section aria-label={test.title}>
        <div className="mb-6">
          <ProgressBar current={statementNumber + 1} total={totalStatements} />
        </div>
        <StatementScreen
          statementText={statement.text}
          note={statement.note}
          index={statementNumber}
          total={totalStatements}
          blockIndex={progress.blockIndex}
          blockTotal={block.statements.length}
          selected={
            (progress.answers[statement.id] as ScaleValue | undefined) ?? null
          }
          onAnswer={(value) =>
            update({
              answers: { ...progress.answers, [statement.id]: value },
            })
          }
          onNext={() => {
            if (isLastStatement) {
              if (isLastBlock) {
                setStage("tasksIntro");
                return;
              }
              update({ blockIndex: progress.blockIndex + 1, statementIndex: 0 });
              setStage("block");
              return;
            }
            update({ statementIndex: progress.statementIndex + 1 });
          }}
          onBack={() => {
            if (progress.statementIndex === 0) {
              setStage("block");
              return;
            }
            update({ statementIndex: progress.statementIndex - 1 });
          }}
          canGoBack
        />
      </section>
    );
  }

  /* ---------- Блок задач ---------- */
  if (stage === "tasksIntro") {
    return (
      <section aria-label={test.tasks.title}>
        <SpecialText className="mb-1 text-2xl font-bold sm:text-3xl">
          {test.tasks.title}
        </SpecialText>
        <p className="mb-6 text-sm leading-relaxed text-stone-600">
          {test.tasks.intro}
        </p>
        <div className="mb-6 flex items-center justify-between">
          <PixelButton
            type="button"
            data-testid="back-btn"
            onClick={() => {
              const lastBlock = test.blocks.length - 1;
              update({
                blockIndex: lastBlock,
                statementIndex:
                  test.blocks[lastBlock].statements.length - 1,
              });
              setStage("statements");
            }}
            className="min-h-11 px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
          >
            Назад
          </PixelButton>
          <div className="flex gap-2">
            <PixelButton
              type="button"
              data-testid="skip-tasks-btn"
              onClick={() => {
                update({ tasksDone: true });
                finish();
              }}
              className="min-h-11 px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            >
              Пропустить
            </PixelButton>
            <PixelButton
              type="button"
              variant="primary"
              data-testid="next-btn"
              onClick={() => setStage("task")}
              className="min-h-11 px-6 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            >
              Решать задачи
            </PixelButton>
          </div>
        </div>
      </section>
    );
  }

  /* ---------- Задачи ---------- */
  if (stage === "task" && task) {
    const taskIndex = test.tasks.items.findIndex((t) => t.id === task.id);
    return (
      <section aria-label={test.tasks.title}>
        <div className="mb-6">
          <ProgressBar current={taskIndex + 1} total={test.tasks.items.length} />
        </div>
        <TaskScreen
          task={task}
          index={taskIndex}
          total={test.tasks.items.length}
          selected={progress.taskAnswers[task.id] ?? null}
          onAnswer={(optionIndex) =>
            update({
              taskAnswers: { ...progress.taskAnswers, [task.id]: optionIndex },
            })
          }
          onNext={() => {
            const isLast = taskIndex === test.tasks.items.length - 1;
            if (isLast) {
              update({ tasksDone: true });
              finish();
              return;
            }
            update({ taskIndex: taskIndex + 1 });
          }}
          onBack={() => {
            if (taskIndex === 0) {
              setStage("tasksIntro");
              return;
            }
            update({ taskIndex: taskIndex - 1 });
          }}
          canGoBack
        />
      </section>
    );
  }

  /* ---------- Результат ---------- */
  return (
    <OrientationResultScreen
      test={test}
      result={result}
      scored={scored}
      confidence={confidence}
      onRestart={restart}
      onNavigate={onNavigate}
    />
  );
}
