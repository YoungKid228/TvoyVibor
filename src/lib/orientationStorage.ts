import { SCALE_VALUES } from "../types/orientation";

/** Сохранённый прогресс профориентационного теста */
export type OrientationProgress = {
  testId: string;
  /** Ответы по утверждениям: id утверждения → балл 1…5 */
  answers: Record<string, number | null>;
  /** Ответы по задачам: id задачи → индекс выбранного варианта */
  taskAnswers: Record<string, number>;
  /** Индекс текущего блока (утверждения) */
  blockIndex: number;
  /** Индекс текущего утверждения внутри блока */
  statementIndex: number;
  /** Индекс текущей задачи в блоке с вариантами ответа */
  taskIndex: number;
  /** Блок задач пройден (задачи отвечены или пропущены) */
  tasksDone: boolean;
  updatedAt: string;
};

export const ORIENTATION_STORAGE_KEY = "pgu-econ-orientation-v1";

function isValidProgress(value: unknown): value is OrientationProgress {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  if (typeof v.testId !== "string") return false;
  if (typeof v.answers !== "object" || v.answers === null) return false;
  if (typeof v.taskAnswers !== "object" || v.taskAnswers === null) return false;
  for (const answer of Object.values(v.answers)) {
    if (
      answer !== null &&
      !SCALE_VALUES.includes(answer as (typeof SCALE_VALUES)[number])
    ) {
      return false;
    }
  }
  for (const answer of Object.values(v.taskAnswers)) {
    if (typeof answer !== "number" || !Number.isInteger(answer)) return false;
  }
  return (
    typeof v.blockIndex === "number" &&
    typeof v.statementIndex === "number" &&
    typeof v.taskIndex === "number" &&
    typeof v.tasksDone === "boolean" &&
    typeof v.updatedAt === "string"
  );
}

export function loadOrientationProgress(
  testId: string,
): OrientationProgress | null {
  try {
    const stored = localStorage.getItem(ORIENTATION_STORAGE_KEY);
    if (stored == null) return null;
    const parsed: unknown = JSON.parse(stored);
    if (!isValidProgress(parsed) || parsed.testId !== testId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveOrientationProgress(p: OrientationProgress): void {
  try {
    localStorage.setItem(ORIENTATION_STORAGE_KEY, JSON.stringify(p));
  } catch {
    // localStorage может быть недоступен — прогресс не критичен
  }
}

export function clearOrientationProgress(testId: string): void {
  try {
    const current = loadOrientationProgress(testId);
    if (current) localStorage.removeItem(ORIENTATION_STORAGE_KEY);
  } catch {
    // ignore
  }
}
