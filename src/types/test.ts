export type Profession = {
  id: string;
  directionId: string;
  programId: string;
  title: string;
  description: string;
};

/** Карьерная траектория профессии: старт, рост и альтернативные пути. */
export type ProfessionCareer = {
  /** Стартовые позиции */
  start: string[];
  /** Карьерный рост по ступеням */
  growth: string[];
  /** Альтернативные пути (горизонтальный рост, смежные сферы) */
  alternatives: string[];
};

/**
 * Содержимое карточки галереи профессий.
 * null означает «информация готовится» — раздел будет заполнен
 * из файлов-образцов галереи профессий.
 */
export type ProfessionDetail = {
  /** Задачи специалиста — каждый пункт с новой строки */
  tasks: string[] | null;
  /** Hard skills (профессиональные компетенции) */
  hardSkills: string[] | null;
  /** Soft skills (гибкие навыки) */
  softSkills: string[] | null;
  salary: string | null;
  career: ProfessionCareer | null;
  /**
   * Программы ПГУ, по которым готовится профессия (id из programs.json).
   * null — раздел не заполнен.
   */
  relatedPrograms?: string[] | null;
};

export type ProgramCareer = {
  /** Сфера трудоустройства, например «В банке» */
  area: string;
  text: string;
};

/** Группированный список: дисциплины или компетенции по видам деятельности */
export type ProgramGroup = {
  group: string;
  items: string[];
};

/**
 * Детальные сведения по профилю программы (из данных официальной страницы).
 * null — информация на источнике отсутствует, раздел помечается как «готовится».
 */
export type ProgramProfile = {
  /** Должно совпадать с одним из значений Program.profiles */
  name: string;
  budgetPlaces: number | null;
  paidPlaces: number | null;
  passScore: number | null;
  /** Вступительные испытания, например «Экономика — 60 баллов» */
  exams: string[] | null;
  /** Форма обучения профиля, если она отличается от общих форм программы */
  forms: string[] | null;
  /** Причина отсутствия данных, например «информация готовится» */
  note: string | null;
  description: string[] | null;
  highlights: string[] | null;
  headQuote: string | null;
  outcomes: string | null;
  careers: ProgramCareer[] | null;
  howItWorks: string[] | null;
  disciplines: string[] | null;
  /** Компетенции профиля (для программ с несколькими профилями) */
  competencies: ProgramGroup[] | null;
  generalCompetencies: string[] | null;
};

/**
 * Вариант поступления на программу: форма обучения + база поступления,
 * срок, количество мест и стоимость (данные приёмной кампании).
 * Нужен там, где срок и места зависят от формы И базы (СПО: на базе
 * 9 или 11 классов; бакалавриат/магистратура: очная и заочная).
 */
export type ProgramOption = {
  /** Форма обучения: «Очная» / «Заочная» */
  form: string;
  /** База поступления, например «На базе 11 классов» */
  base: string | null;
  /** Срок обучения по этому варианту */
  duration: string | null;
  budgetPlaces: number | null;
  paidPlaces: number | null;
  /** Стоимость обучения в год, если указана */
  costPerYear: string | null;
  /** Профили, на которые принимают по этому варианту (магистратура) */
  profiles: string[] | null;
};

export type Program = {
  id: string;
  code: string;
  title: string;
  level: string;
  profiles: string[];
  forms: string[];
  duration: string | null;
  /** Срок обучения по каждой форме обучения, ключи совпадают с forms */
  durationByForm: Record<string, string> | null;
  language: string | null;
  costPerYear: string | null;
  /** Стоимость по каждой форме обучения, ключи совпадают с forms */
  costPerYearByForm: Record<string, string> | null;
  baseEducation: string | null;
  faculty: string | null;
  department: string | null;
  head: { name: string; title: string; bio: string | null } | null;
  qualification: string | null;
  activityTypes: string[] | null;
  /** Дополнительные сведения о квалификации и видах деятельности (из учебного плана/ООП) */
  qualificationDetails: string[] | null;
  /** Группы вступительных испытаний по базам поступления */
  admission: ProgramGroup[] | null;
  /** Варианты поступления: форма, база, срок, места и стоимость */
  admissionOptions: ProgramOption[] | null;
  /** Примечания под вариантами поступления: поступление без ЕГЭ, ускоренная программа */
  admissionNotes: string[] | null;
  description: string[] | null;
  outcomes: string | null;
  howItWorks: string[] | null;
  disciplines: ProgramGroup[] | null;
  competencies: ProgramGroup[] | null;
  generalCompetencies: string[] | null;
  careers: ProgramCareer[] | null;
  partners: string[] | null;
  profileDetails: ProgramProfile[];
  /** Официальная страница программы на сайте ПГУ */
  sourceUrl: string | null;
  /** Разделы, по которым на источнике нет данных */
  pending: string[];
};

export type Direction = {
  id: string;
  title: string;
  programs: string[];
};
