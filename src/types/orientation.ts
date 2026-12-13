/**
 * Типы профориентационных тестов новой методики
 * («Экономика, финансы и кредит»).
 *
 * Методика: прямые утверждения по шкале 1…5, подсчёт сумм по блокам
 * и по тесту в целом. Обратных пунктов нет — согласие всегда добавляет балл.
 */

/** Ответ по 5-балльной шкале: 1 — «совсем не про меня», 5 — «точно про меня» */
export type ScaleValue = 1 | 2 | 3 | 4 | 5;

export const SCALE_VALUES: readonly ScaleValue[] = [1, 2, 3, 4, 5];

export const SCALE_LABELS: Record<ScaleValue, string> = {
  1: "Совсем не про меня",
  2: "Скорее не про меня",
  3: "Не знаю / когда как",
  4: "Скорее про меня",
  5: "Точно про меня",
};

/** Кому адресован тест */
export type Audience = "school" | "adult";

/** Утверждение внутри блока */
export type Statement = {
  id: string;
  text: string;
  /** Пометка ситуации, например «[без вуза]» */
  note?: string;
  /**
   * Признак утверждения — ключ матрицы весов профессий
   * (`src/data/testBlueprint.json`). По нему считается вес утверждения
   * для каждой профессии.
   */
  trait?: string;
};

/** Блок утверждений: идёт в тесте отдельным экраном */
export type TestBlock = {
  id: string;
  /** Заголовок блока, например «Блок А. Интерес к делу» */
  title: string;
  /** Что измеряет блок */
  measures: string;
  statements: Statement[];
};

/** Задача с вариантами ответа */
export type TaskItem = {
  id: string;
  text: string;
  options: string[];
  /** Индекс верного варианта */
  answerIndex: number;
};

/** Дополнительный блок «короткая проверка по математике» */
export type TaskSection = {
  title: string;
  intro: string;
  items: TaskItem[];
};

/** Куда ведёт кнопка на экране окончания теста */
export type EndingTarget =
  | { kind: "directions" }
  | { kind: "gallery" }
  | { kind: "game" }
  | { kind: "program"; programId: string; profileName?: string }
  | { kind: "profession"; professionId: string };

export type EndingAction = {
  label: string;
  target: EndingTarget;
};

/** Тон экрана окончания — разные итоги выглядят по-разному */
export type EndingTone = "success" | "info" | "warning" | "neutral";

/** Диапазон итогового балла и свой экран окончания */
export type ResultBand = {
  id: string;
  /** Минимум суммы баллов (включительно) */
  min: number;
  /** Максимум суммы баллов (включительно) */
  max: number;
  /** Подпись диапазона в таблице интерпретации, например «80–100» */
  range: string;
  title: string;
  meaning: string;
  action: string;
  tone: EndingTone;
  /** Экран окончания: заголовок и переходы */
  ending: {
    headline: string;
    text: string;
    actions: EndingAction[];
  };
};

/** Условие профиля по блокам: блок и порог в процентах */
export type BlockCondition = {
  block: string;
  gte?: number;
  lt?: number;
};

/** Интерпретация результата по блокам: первое подходящее условие выигрывает */
export type BlockProfile = {
  id: string;
  condition: { all: BlockCondition[] };
  meaning: string;
  recommendation: string;
};

/** Вывод по результату задач с вариантами ответа */
export type TaskVerdict = {
  min: number;
  max: number;
  verdict: string;
};

/** Что делать после прохождения теста */
export type AfterTest = {
  title: string;
  text: string;
};

export type OrientationTest = {
  id: string;
  audience: Audience;
  title: string;
  /** Кому и зачем тест */
  subtitle: string;
  /** Ориентировочное время прохождения */
  duration: string;
  /** Вводный текст перед первым блоком */
  intro: string[];
  /** Как отвечать */
  howTo: string[];
  blocks: TestBlock[];
  tasks: TaskSection;
  /** Таблица интерпретации общего балла */
  resultBands: ResultBand[];
  /** Показывать ли процент соответствия (в Тесте 1 процент не нужен) */
  showPercent: boolean;
  /** Профили по блокам */
  blockProfiles: BlockProfile[];
  /** Выводы по задачам */
  taskVerdicts: TaskVerdict[];
  /** Что делать после прохождения */
  afterTest: AfterTest;
};
