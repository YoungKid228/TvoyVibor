import { describe, expect, it } from "vitest";
import directions from "../src/data/directions.json";
import professionsData from "../src/data/professions.json";
import programsData from "../src/data/programs.json";
import professionDetailsData from "../src/data/professionDetails.json";
import testsData from "../src/data/orientation-tests.json";
import type {
  Profession,
  Program,
} from "../src/types/test";
import type { OrientationTest } from "../src/types/orientation";

const professions = professionsData as Profession[];
const programs = programsData as Program[];
const professionDetails = professionDetailsData as Record<
  string,
  {
    tasks: string[] | null;
    hardSkills: string[] | null;
    softSkills: string[] | null;
    salary: string | null;
    career: {
      start: string[];
      growth: string[];
      alternatives: string[];
    } | null;
    relatedPrograms?: string[] | null;
  }
>;
const { tests } = testsData as unknown as {
  tests: OrientationTest[];
};

const professionIds = new Set(professions.map((p) => p.id));
const directionIds = new Set(directions.map((d) => d.id));
const programIds = new Set(programs.map((p) => p.id));

/** Опубликованные профессии направления */
const publishedProfessionIds = [
  "insurance_agent",
  "tax_consultant",
  "business_analyst",
  "credit_specialist",
  "financial_analyst",
  "procurement_specialist",
  "economist",
  "accountant",
  "budgeting_specialist",
  "economic_security",
];

function uniqueIds(ids: string[]): boolean {
  return new Set(ids).size === ids.length;
}

describe("data integrity", () => {
  it("publishes exactly 10 professions with unique ids", () => {
    expect(professions).toHaveLength(10);
    expect(uniqueIds(professions.map((p) => p.id))).toBe(true);
  });

  it("keeps all published professions", () => {
    for (const id of publishedProfessionIds) {
      expect(professionIds.has(id), id).toBe(true);
    }
    expect([...professionIds].sort()).toEqual([...publishedProfessionIds].sort());
  });

  it("distributes professions across the four published programs", () => {
    for (const p of professions) {
      expect(programIds.has(p.programId), `${p.id}: ${p.programId}`).toBe(true);
      expect(directionIds.has(p.directionId), p.id).toBe(true);
    }
    const byProgram = new Map<string, number>();
    for (const p of professions) {
      byProgram.set(p.programId, (byProgram.get(p.programId) ?? 0) + 1);
    }
    for (const program of programs) {
      expect(byProgram.get(program.id) ?? 0, program.id).toBeGreaterThan(0);
    }
    expect(byProgram.size).toBe(4);
  });

  it("every test covers its declared audience with blocks and tasks", () => {
    const audiences = new Set<string>();
    for (const test of tests) {
      audiences.add(test.audience);
      expect(test.blocks.length, test.id).toBeGreaterThan(0);
      expect(test.tasks.items.length, test.id).toBe(5);
      expect(test.resultBands.length, test.id).toBeGreaterThan(0);
      expect(test.blockProfiles.length, test.id).toBeGreaterThan(0);
    }
    expect(audiences.has("school")).toBe(true);
    expect(audiences.has("adult")).toBe(true);
  });

  it("all ids are unique within their sets", () => {
    expect(uniqueIds(tests.map((t) => t.id))).toBe(true);
    expect(uniqueIds(programs.map((p) => p.id))).toBe(true);
  });
});

describe("orientation tests", () => {
  it("Тест 1 содержит 20 утверждений в трёх блоках", () => {
    const school = tests.find((t) => t.audience === "school")!;
    expect(school.blocks.map((b) => b.id)).toEqual(["A", "B", "V"]);
    expect(school.blocks.map((b) => b.statements.length)).toEqual([6, 7, 7]);
    expect(
      school.blocks.reduce((sum, b) => sum + b.statements.length, 0),
    ).toBe(20);
  });

  it("Тест 2 содержит 32 утверждения в четырёх блоках", () => {
    const adult = tests.find((t) => t.audience === "adult")!;
    expect(adult.blocks.map((b) => b.id)).toEqual(["A", "B", "V", "G"]);
    expect(adult.blocks.map((b) => b.statements.length)).toEqual([8, 6, 8, 10]);
    expect(
      adult.blocks.reduce((sum, b) => sum + b.statements.length, 0),
    ).toBe(32);
  });

  it("все утверждения имеют уникальные id", () => {
    for (const test of tests) {
      const ids = test.blocks.flatMap((b) => b.statements.map((s) => s.id));
      expect(uniqueIds(ids), test.id).toBe(true);
    }
  });

  it("диапазоны итоговых баллов покрывают всю шкалу теста без дыр", () => {
    for (const test of tests) {
      const sorted = [...test.resultBands].sort((a, b) => a.min - b.min);
      const totalMin = test.blocks.reduce(
        (sum, b) => sum + b.statements.length,
        0,
      );
      const totalMax = totalMin * 5;
      expect(sorted[0].min, test.id).toBe(totalMin);
      expect(sorted[sorted.length - 1].max, test.id).toBe(totalMax);
      for (let i = 1; i < sorted.length; i++) {
        expect(sorted[i].min, `${test.id}: ${sorted[i].id}`).toBe(
          sorted[i - 1].max + 1,
        );
      }
    }
  });

  it("условия профилей ссылаются на существующие блоки", () => {
    for (const test of tests) {
      const blockIds = new Set(test.blocks.map((b) => b.id));
      for (const profile of test.blockProfiles) {
        for (const condition of profile.condition.all) {
          expect(blockIds.has(condition.block), `${test.id}: ${condition.block}`).toBe(
            true,
          );
        }
      }
    }
  });

  it("экраны окончания ведут на существующие программы", () => {
    for (const test of tests) {
      for (const band of test.resultBands) {
        expect(band.ending.actions.length, `${test.id}: ${band.id}`).toBeGreaterThan(
          0,
        );
        for (const action of band.ending.actions) {
          if (action.target.kind === "program") {
            expect(
              programIds.has(action.target.programId),
              `${test.id}: ${action.target.programId}`,
            ).toBe(true);
          }
        }
      }
    }
  });

  it("у каждой задачи четыре варианта и верный ответ в их пределах", () => {
    for (const test of tests) {
      for (const item of test.tasks.items) {
        expect(item.options, item.id).toHaveLength(4);
        expect(item.answerIndex, item.id).toBeGreaterThanOrEqual(0);
        expect(item.answerIndex, item.id).toBeLessThan(4);
      }
    }
  });
});

describe("profession details (gallery)", () => {
  it("has a detail entry for every profession", () => {
    for (const p of professions) {
      expect(professionDetails[p.id], p.id).toBeDefined();
      expect(professionDetails[p.id]).toHaveProperty("tasks");
      expect(professionDetails[p.id]).toHaveProperty("hardSkills");
      expect(professionDetails[p.id]).toHaveProperty("softSkills");
      expect(professionDetails[p.id]).toHaveProperty("salary");
      expect(professionDetails[p.id]).toHaveProperty("career");
    }
  });

  it("keeps detail sections either null or nonempty strings", () => {
    for (const [id, detail] of Object.entries(professionDetails)) {
      for (const key of ["salary"] as const) {
        const value = detail[key];
        if (value !== null) {
          expect(typeof value === "string" && value.length > 0, `${id}.${key}`).toBe(
            true,
          );
        }
      }
    }
  });

  it("fills all profession detail sections from the gallery source", () => {
    for (const p of professions) {
      const detail = professionDetails[p.id];
      expect(detail.tasks?.length, `${p.id}.tasks`).toBeGreaterThan(0);
      expect(detail.hardSkills?.length, `${p.id}.hardSkills`).toBeGreaterThan(0);
      expect(detail.softSkills?.length, `${p.id}.softSkills`).toBeGreaterThan(0);
      expect(detail.salary, `${p.id}.salary`).toBeTruthy();
      expect(detail.career?.start.length, `${p.id}.career.start`).toBeGreaterThan(0);
      expect(detail.career?.growth.length, `${p.id}.career.growth`).toBeGreaterThan(0);
      expect(
        detail.career?.alternatives.length,
        `${p.id}.career.alternatives`,
      ).toBeGreaterThan(0);
    }
  });

  it("keeps every list item nonempty", () => {
    for (const [id, detail] of Object.entries(professionDetails)) {
      const lists = [
        detail.tasks,
        detail.hardSkills,
        detail.softSkills,
        detail.career?.start,
        detail.career?.growth,
        detail.career?.alternatives,
      ];
      for (const list of lists) {
        for (const item of list ?? []) {
          expect(item.trim().length, id).toBeGreaterThan(0);
        }
      }
    }
  });

  it("links every profession to existing programs", () => {
    for (const p of professions) {
      const related = professionDetails[p.id].relatedPrograms ?? [];
      expect(related.length, `${p.id}.relatedPrograms`).toBeGreaterThan(0);
      for (const programId of related) {
        expect(programIds.has(programId), `${p.id}: ${programId}`).toBe(true);
      }
      expect(related, `${p.id}.relatedPrograms`).toContain(p.programId);
    }
  });
});

describe("programs", () => {
  it("lists the four published programs with correct codes", () => {
    const byId = new Map(programs.map((p) => [p.id, p]));
    expect(byId.get("banking")?.code).toBe("38.02.07");
    expect(byId.get("econ_accounting")?.code).toBe("38.02.01");
    expect(byId.get("finance_credit")?.code).toBe("38.03.01");
    expect(byId.get("masters")?.code).toBe("38.04.01");
  });

  it("показывает сначала высшее образование, потом СПО", () => {
    expect(programs.map((p) => p.level)).toEqual([
      "Бакалавриат",
      "Магистратура",
      "СПО",
      "СПО",
    ]);
  });

  it("объясняет поступление без ЕГЭ и ускоренную программу", () => {
    const byId = new Map(programs.map((p) => [p.id, p]));
    expect(byId.get("banking")?.admissionNotes).toContain("Поступление без ЕГЭ.");
    expect(byId.get("econ_accounting")?.admissionNotes).toContain(
      "Поступление без ЕГЭ.",
    );
    const bachelorNotes = byId.get("finance_credit")?.admissionNotes ?? [];
    expect(bachelorNotes.join(" ")).toContain("без ЕГЭ");
    expect(bachelorNotes.join(" ")).toContain("ускоренной программе");
    expect(bachelorNotes.join(" ")).toContain("3 года");
  });

  it("declares the three master's profiles", () => {
    const masters = programs.find((p) => p.id === "masters")!;
    expect(masters.profiles).toHaveLength(3);
  });

  it("links every program to its official pgusa.ru page", () => {
    const expected = new Map([
      ["banking", "https://pgusa.ru/admission/op/Bankovskoe_delo/"],
      ["econ_accounting", "https://pgusa.ru/admission/op/380201kl11/?tabs-368=1"],
      ["finance_credit", "https://pgusa.ru/admission/op/economics/"],
      ["masters", "https://pgusa.ru/admission/op/economics-mag/"],
    ]);
    for (const program of programs) {
      expect(program.sourceUrl).toBe(expected.get(program.id));
    }
  });

  it("profileDetails names match the declared profile names", () => {
    for (const program of programs) {
      const detailNames = program.profileDetails.map((d) => d.name);
      expect(detailNames).toEqual(program.profiles);
    }
  });

  it("carries admission facts taken from the official pages", () => {
    const byId = new Map(programs.map((p) => [p.id, p]));

    expect(byId.get("banking")?.duration).toBe("1 год 10 месяцев");
    expect(byId.get("banking")?.durationByForm).toMatchObject({
      "Очная": "1 год 10 месяцев",
      "Заочная": "3 года 10 месяцев",
    });
    expect(byId.get("banking")?.qualification).toBe("специалист банковского дела");
    expect(byId.get("banking")?.activityTypes).toHaveLength(2);
    /* Профессиональные компетенции на уровне программы убраны из приложения */
    expect(byId.get("banking")?.competencies).toBeNull();
    expect(byId.get("banking")?.generalCompetencies).toBeNull();
    expect(byId.get("banking")?.profileDetails[0]?.paidPlaces).toBe(30);

    const econAcc = byId.get("econ_accounting")!;
    expect(econAcc.baseEducation).toBe("На базе 11 классов");
    expect(econAcc.qualification).toBe("бухгалтер");
    expect(econAcc.activityTypes).toHaveLength(2);
    expect(econAcc.competencies).toBeNull();
    expect(econAcc.generalCompetencies).toBeNull();

    const bachelor = byId.get("finance_credit")!;
    expect(bachelor.duration).toBe("4 года");
    expect(bachelor.durationByForm).toMatchObject({
      "Очная": "4 года",
      "Заочная": "4 года 6 месяцев",
    });
    expect(bachelor.costPerYearByForm).toMatchObject({
      "Очная": "173 500 руб./год",
      "Заочная": "127 500 руб./год",
    });
    expect(bachelor.profileDetails[0]).toMatchObject({
      budgetPlaces: 20,
      paidPlaces: 3,
      passScore: 155,
    });
    expect(bachelor.admission).toHaveLength(2);

    const masters = byId.get("masters")!;
    expect(masters.duration).toBe("2 года");
    expect(masters.durationByForm).toMatchObject({
      "Очная": "2 года",
      "Заочная": "2 года 6 месяцев",
    });
    expect(masters.profileDetails).toHaveLength(3);
    const [security, ecommerce, analytics] = masters.profileDetails;
    // профиль «Экономическая безопасность…»: данные из ООП (PDF) —
    // описание и компетенции заполнены, места — заочная форма
    expect(security.description).not.toBeNull();
    expect(security.budgetPlaces).toBe(8);
    expect(security.paidPlaces).toBe(10);
    expect(security.forms).toEqual(["Заочная"]);
    const securityCompetencies = (security.competencies ?? []).flatMap((g) => g.items);
    expect(securityCompetencies.length).toBeGreaterThanOrEqual(13);
    expect(securityCompetencies.some((c) => c.startsWith("УК-"))).toBe(false);
    expect(securityCompetencies.some((c) => c.startsWith("ПК-"))).toBe(false);
    expect(securityCompetencies[0]).toMatch(/^Способен|^Построение/);
    expect(ecommerce.description).not.toBeNull();
    expect(ecommerce.paidPlaces).toBe(10);
    expect(analytics.description).not.toBeNull();
    expect(analytics.disciplines).toHaveLength(12);
    expect(analytics.exams).toEqual(["Экономика"]);
  });

  it("declares which sections are pending for each program", () => {
    for (const program of programs) {
      for (const section of program.pending) {
        expect(
          ["Описание", "Дисциплины", "Компетенции", "Карьерные перспективы"],
          `${program.id}: ${section}`,
        ).toContain(section);
      }
    }
    const byId = new Map(programs.map((p) => [p.id, p]));
    expect(byId.get("banking")?.pending).toEqual([]);
    expect(byId.get("econ_accounting")?.pending).toEqual([]);
    expect(byId.get("finance_credit")?.pending).toEqual([]);
    expect(byId.get("masters")?.pending).toEqual([]);
  });

  it("fills banking content from the ООП and the 2026 curriculum", () => {
    const banking = programs.find((p) => p.id === "banking")!;
    expect(banking.description).not.toBeNull();
    expect(banking.disciplines).toHaveLength(3);
    expect(banking.careers).not.toBeNull();
    expect(banking.qualificationDetails).not.toBeNull();
    expect(banking.disciplines!.some((g) => g.items.some((i) => i.includes("Агент банка")))).toBe(true);
  });

  it("fills econ_accounting content from the ООП and the curriculum", () => {
    const ea = programs.find((p) => p.id === "econ_accounting")!;
    expect(ea.description).not.toBeNull();
    expect(ea.disciplines).toHaveLength(4);
    expect(ea.careers).not.toBeNull();
    expect(ea.qualificationDetails).not.toBeNull();
  });

  it("drops duplicated and curriculum-specific notes from СПО qualifications", () => {
    for (const id of ["banking", "econ_accounting"]) {
      const program = programs.find((p) => p.id === id)!;
      const text = (program.qualificationDetails ?? []).join(" ");
      expect(text).not.toMatch(/ФГОС СПО/i);
      expect(text).not.toMatch(/Срок обучения/i);
      expect(text).not.toMatch(/практик/i);
      expect(text).not.toMatch(/курсов/i);
    }
  });

  it("keeps the admission contact details of the program head", () => {
    for (const id of ["finance_credit", "masters"]) {
      const head = programs.find((p) => p.id === id)!.head!;
      expect(head.title).not.toMatch(/доцент/i);
      expect(head.bio).toContain("+79246440575");
      expect(head.bio).toContain("Советская, 74");
    }
  });

  it("keeps no scores in the admission data", () => {
    for (const program of programs) {
      const text = JSON.stringify([
        program.admission,
        program.profileDetails.map((d) => d.exams),
      ]);
      expect(text, program.id).not.toMatch(/балл/i);
      expect(text, program.id).not.toMatch(/—\s*\d{2,3}/);
    }
  });

  it("does not expose professional competencies at the program level", () => {
    const bachelor = programs.find((p) => p.id === "finance_credit")!;
    expect(bachelor.competencies).toBeNull();
    expect(bachelor.generalCompetencies).toBeNull();
    expect(bachelor.profileDetails[0]?.note).toContain("15 платных мест");
  });

  it("marks mandatory and optional exams for the bachelor program", () => {
    const bachelor = programs.find((p) => p.id === "finance_credit")!;
    const ege = bachelor.admission![0];
    expect(ege.group).toContain("(ЕГЭ)");
    expect(ege.items[0]).toBe(
      "Обязательные: Русский язык, Математика профильного уровня",
    );
    expect(ege.items[1]).toMatch(/^На выбор:/);
    expect(ege.items[1]).toContain("Обществознание");
  });

  it("binds master's profiles to study forms", () => {
    const masters = programs.find((p) => p.id === "masters")!;
    const [security, ecommerce, analytics] = masters.profileDetails;
    expect(security.forms).toEqual(["Заочная"]);
    expect(ecommerce.forms).toEqual(["Очная"]);
    expect(analytics.forms).toEqual(["Очная"]);
  });

  it("carries admission options for every program", () => {
    for (const program of programs) {
      expect(program.admissionOptions, program.id).not.toBeNull();
      expect(program.admissionOptions!.length, program.id).toBeGreaterThan(0);
      for (const option of program.admissionOptions!) {
        expect(option.form, program.id).toBeTruthy();
        expect(option.duration, program.id).toBeTruthy();
        // Места и стоимость в приложении не показываются, поэтому для
        // новых вариантов поступления они могут быть не заполнены.
      }
    }
  });

  it("keeps СПО terms and places from the 2026 admission table", () => {
    const byId = new Map(programs.map((p) => [p.id, p]));

    const banking = byId.get("banking")!.admissionOptions!;
    expect(banking).toHaveLength(4);
    expect(banking[0]).toMatchObject({
      form: "Очная",
      base: "На базе 11 классов",
      duration: "1 год 10 месяцев",
      paidPlaces: 30,
    });
    // очная на базе 9 классов — 2 года 10 месяцев
    expect(banking[1]).toMatchObject({
      form: "Очная",
      base: "На базе 9 классов",
      duration: "2 года 10 месяцев",
    });
    expect(banking[2]).toMatchObject({
      form: "Заочная",
      base: "На базе 9 классов",
      duration: "3 года 10 месяцев",
      paidPlaces: 30,
    });
    expect(banking[3]).toMatchObject({
      form: "Заочная",
      base: "На базе 11 классов",
      duration: "2 года 10 месяцев",
      paidPlaces: 30,
    });

    const ea = byId.get("econ_accounting")!;
    expect(ea.forms).toEqual(["Очная", "Заочная"]);
    expect(ea.admissionOptions).toHaveLength(4);
    expect(ea.admissionOptions![0]).toMatchObject({
      form: "Очная",
      base: "На базе 11 классов",
      duration: "1 год 10 месяцев",
      paidPlaces: 20,
    });
    expect(ea.admissionOptions![1]).toMatchObject({
      form: "Очная",
      base: "На базе 9 классов",
      duration: "2 года 10 месяцев",
      paidPlaces: 30,
    });
    expect(ea.admissionOptions![2]).toMatchObject({
      form: "Заочная",
      base: "На базе 11 классов",
      duration: "2 года 10 месяцев",
      paidPlaces: 20,
    });
    // заочная на базе 9 классов — 3 года 10 месяцев
    expect(ea.admissionOptions![3]).toMatchObject({
      form: "Заочная",
      base: "На базе 9 классов",
      duration: "3 года 10 месяцев",
    });
  });

  it("keeps bachelor and master places, costs and exams", () => {
    const byId = new Map(programs.map((p) => [p.id, p]));

    const bachelor = byId.get("finance_credit")!.admissionOptions!;
    expect(bachelor).toHaveLength(3);
    expect(bachelor[0]).toMatchObject({
      form: "Очная",
      duration: "4 года",
      budgetPlaces: 20,
      paidPlaces: 3,
      costPerYear: "173 500 руб./год",
    });
    // очно-заочная — как очная, 4 года
    expect(bachelor[1]).toMatchObject({
      form: "Очно-заочная",
      duration: "4 года",
      profiles: ["Финансы и кредит"],
    });
    expect(bachelor[2]).toMatchObject({
      form: "Заочная",
      duration: "4 года 6 месяцев",
      paidPlaces: 15,
      costPerYear: "127 500 руб./год",
    });

    const masters = byId.get("masters")!;
    expect(masters.costPerYearByForm).toMatchObject({
      "Очная": "187 500 руб./год",
    });
    expect(masters.admission).toHaveLength(2);
    const admissionText = JSON.stringify(masters.admission);
    /* Баллы в приложении не показываются */
    expect(admissionText).not.toMatch(/балл/i);
    expect(admissionText).toContain("Русский");
    expect(masters.admissionOptions).toHaveLength(2);
    expect(masters.admissionOptions![0]).toMatchObject({
      form: "Очная",
      duration: "2 года",
      paidPlaces: 10,
      costPerYear: "187 500 руб./год",
    });
    expect(masters.admissionOptions![1]).toMatchObject({
      form: "Заочная",
      duration: "2 года 6 месяцев",
      budgetPlaces: 8,
      paidPlaces: 10,
    });
  });

  it("shows competency texts without code prefixes", () => {
    for (const program of programs) {
      const items = [
        ...(program.competencies ?? []).flatMap((g) => g.items),
        ...(program.generalCompetencies ?? []),
        ...program.profileDetails.flatMap((d) => [
          ...(d.competencies ?? []).flatMap((g) => g.items),
          ...(d.generalCompetencies ?? []),
        ]),
      ];
      for (const item of items) {
        expect(item, `${program.id}: ${item}`).not.toMatch(
          /^(ПК\s?\d|ОК\s?\d|УК-\d|ОПК-\d|ПК-\d)/,
        );
      }
    }
  });
});
