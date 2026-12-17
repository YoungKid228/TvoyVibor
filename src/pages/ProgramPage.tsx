import type {
  Program,
  ProgramCareer,
  ProgramGroup,
  ProgramOption,
  ProgramProfile,
  Profession,
} from "../types/test";

type Props = {
  program: Program | undefined;
  professions: Profession[];
  profileName?: string;
  onBack: () => void;
  onOpenProfession: (professionId: string) => void;
  onSelectProfile?: (profileName: string) => void;
};

import PixelButton from "../components/PixelButton";
import PixelCard from "../components/PixelCard";
import { profileSummary } from "../lib/profileCards";

const pendingNote =
  "Раздел готовится — информация будет добавлена с официальной страницы программы.";

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <PixelCard>
      <h3 className="mb-2 text-base font-medium text-stone-700">{title}</h3>
      {children}
    </PixelCard>
  );
}

function PendingSection({ title }: { title: string }) {
  return (
    <PixelCard>
      <h3 className="mb-2 text-base font-medium text-stone-700">{title}</h3>
      <p className="text-sm italic text-stone-400" data-testid="pending-section">
        {pendingNote}
      </p>
    </PixelCard>
  );
}

function Paragraphs({ items }: { items: string[] }) {
  return (
    <div className="flex flex-col gap-2">
      {items.map((text, i) => (
        <p key={i} className="text-sm text-stone-600">
          {text}
        </p>
      ))}
    </div>
  );
}

function GroupList({ groups }: { groups: ProgramGroup[] }) {
  return (
    <div className="flex flex-col gap-3">
      {groups.map((g) => (
        <div key={g.group}>
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-stone-500">
            {g.group}
          </p>
          <ul className="list-inside list-disc text-sm text-stone-600">
            {g.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Метка списка вступительных испытаний: «Обязательные: …», «На выбор: …» */
const ADMISSION_LABELS = ["Обязательные", "На выбор"];

/**
 * Вступительные испытания: метка («Обязательные», «На выбор») — заголовок
 * над своим списком, а не пункт списка.
 */
function AdmissionGroups({ groups }: { groups: ProgramGroup[] }) {
  return (
    <div className="flex flex-col gap-4">
      {groups.map((g) => {
        /* Пункты с меткой разворачиваются в блок «заголовок + список» */
        const blocks: { label: string | null; items: string[] }[] = [];
        for (const item of g.items) {
          const label = ADMISSION_LABELS.find((l) => item.startsWith(`${l}:`));
          if (!label) {
            const last = blocks[blocks.length - 1];
            if (last && last.label === null) last.items.push(item);
            else blocks.push({ label: null, items: [item] });
            continue;
          }
          const subjects = item
            .slice(label.length + 1)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          blocks.push({ label, items: subjects });
        }

        return (
          <div key={g.group}>
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-stone-500">
              {g.group}
            </p>
            <div className="flex flex-col gap-2">
              {blocks.map((block, i) => (
                <div key={`${g.group}-${i}`}>
                  {block.label && (
                    <p className="mb-0.5 text-sm font-medium text-stone-800">
                      {block.label}
                    </p>
                  )}
                  <ul className="list-inside list-disc text-sm text-stone-600">
                    {block.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Careers({ careers }: { careers: ProgramCareer[] }) {
  return (
    <ul className="flex flex-col gap-2 text-sm text-stone-600">
      {careers.map((c) => (
        <li key={c.area}>
          <span className="font-medium text-stone-800">{c.area}</span> — {c.text}
        </li>
      ))}
    </ul>
  );
}

/**
 * Убирает из текста минимальные баллы:
 * «Русский язык — 40» → «Русский язык»,
 * «экономика — 60 баллов» → «экономика».
 * Границы слов заданы через \p{L}, потому что \b в JS работает только с ASCII.
 */
function stripScores(text: string): string {
  return text
    .replace(
      /\s*[—–-]\s*(?:не\s+менее\s+)?\d+\s*балл(?:ов|а)?(?![\p{L}])/giu,
      " ",
    )
    .replace(/\s*[—–-]\s*\d+(?!\d)\s*$/u, "")
    .replace(/\(\s*\d+\s*балл(?:ов|а)?(?!\p{L})\s*\)/giu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Варианты поступления: форма, база и срок обучения.
 * Количество мест, стоимость и проходные баллы в приложении не показываются.
 * Направление, в котором пользователь уже находится, не дублируется.
 */
function AdmissionOptions({
  program,
  options,
  notes,
  activeProfile,
}: {
  program: Program;
  options: ProgramOption[];
  notes: string[] | null;
  /** Направленность, открытая сейчас — её не повторяем в списке */
  activeProfile?: string | null;
}) {
  return (
    <>
      <ul className="flex flex-col gap-3" data-testid="admission-options">
        {options.map((option, i) => {
          /* Убираем профиль, совпадающий с названием программы и с текущей направленностью */
          const profiles = (option.profiles ?? [])
            .filter((p) => !isProfileRedundant(program, p))
            .filter((p) => p !== activeProfile);
          return (
            <li
              key={`${option.form}-${option.base ?? i}`}
              className="border-2 border-stone-200 bg-stone-50/60 p-2"
            >
              <p className="text-sm font-medium text-stone-800">
                {option.form}
                {option.base ? ` · ${option.base.toLowerCase()}` : ""}
              </p>
              <ul className="mt-1 flex flex-col gap-0.5 text-sm text-stone-600">
                {option.duration && <li>Срок обучения: {option.duration}</li>}
                {profiles.length > 0 && (
                  <li>
                    Направления:{" "}
                    {profiles.join(", ")}
                  </li>
                )}
              </ul>
            </li>
          );
        })}
      </ul>
      {notes && notes.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 text-sm text-stone-600">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Название профиля дублирует название программы — не показываем его повторно */
function isProfileRedundant(program: Program, profile: string): boolean {
  const normalize = (s: string) =>
    s.replace(/\s*\(.*\)\s*/, "").replace(/ё/g, "е").trim().toLowerCase();
  return normalize(program.title) === normalize(profile);
}

/**
 * Язык обучения — единственная строка фактов о программе:
 * формы и сроки уже перечислены в блоке «Варианты поступления».
 */
function ProgramFacts({ program }: { program: Program }) {
  if (!program.language) return null;
  return (
    <ul className="mb-4 mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600">
      <li>Язык обучения: {program.language}</li>
    </ul>
  );
}

function ProfileSection({ profile }: { profile: ProgramProfile }) {
  const hasContent =
    profile.description ||
    profile.highlights ||
    profile.headQuote ||
    profile.outcomes ||
    profile.careers ||
    profile.howItWorks ||
    profile.disciplines ||
    profile.competencies;

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4">
      <h3 className="text-base font-semibold text-stone-800" data-testid="profile-name">
        {profile.name}
      </h3>
      {!hasContent && (
        <p className="mt-2 text-sm italic text-stone-400" data-testid="pending-section">
          {pendingNote}
        </p>
      )}

      {profile.highlights && (
        <ul className="mt-3 flex flex-col gap-1 text-sm text-stone-600">
          {profile.highlights.map((h) => (
            <li key={h} className="rounded-lg bg-orange-50 px-3 py-2 text-orange-900">
              {h}
            </li>
          ))}
        </ul>
      )}
      {profile.outcomes && (
        <div className="mt-3">
          <h4 className="mb-1 text-sm font-medium text-stone-700">
            Что я смогу после обучения?
          </h4>
          <p className="text-sm text-stone-600">{profile.outcomes}</p>
        </div>
      )}
      {profile.careers && (
        <div className="mt-3">
          <h4 className="mb-1 text-sm font-medium text-stone-700">
            Карьерные перспективы
          </h4>
          <Careers careers={profile.careers} />
        </div>
      )}
      {profile.howItWorks && (
        <div className="mt-3">
          <h4 className="mb-1 text-sm font-medium text-stone-700">
            Как проходит обучение?
          </h4>
          <Paragraphs items={profile.howItWorks} />
        </div>
      )}
      {profile.disciplines && (
        <div className="mt-3">
          <h4 className="mb-1 text-sm font-medium text-stone-700">
            Что я буду изучать?
          </h4>
          <ul className="list-inside list-disc text-sm text-stone-600">
            {profile.disciplines.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      )}
      {profile.competencies && (
        <div className="mt-3">
          <h4 className="mb-1 text-sm font-medium text-stone-700">Компетенции</h4>
          <GroupList groups={profile.competencies} />
        </div>
      )}
      {profile.headQuote && (
        <blockquote className="mt-3 border-l-4 border-orange-300 pl-3 text-sm italic text-stone-600">
          «{profile.headQuote}»
        </blockquote>
      )}
    </div>
  );
}

export default function ProgramPage({
  program,
  professions,
  profileName,
  onBack,
  onOpenProfession,
  onSelectProfile,
}: Props) {
  if (!program) {
    return (
      <p className="text-stone-600">
        Направление не найдено.{" "}
        <button
          type="button"
          onClick={onBack}
          className="text-orange-700 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
        >
          К списку направлений
        </button>
      </p>
    );
  }

  const related = professions.filter((p) => p.programId === program.id);
  const isMultiProfile = program.profiles.length > 1;
  const selectedProfile =
    profileName !== undefined
      ? program.profileDetails.find((p) => p.name === profileName)
      : undefined;
  const shownProfiles =
    isMultiProfile && selectedProfile ? [selectedProfile] : program.profileDetails;
  /* Направленность, открытая сейчас: для магистратуры — выбранный профиль,
     для остальных — единственный профиль программы */
  const activeProfile = isMultiProfile
    ? (selectedProfile?.name ?? null)
    : (program.profiles[0] ?? null);

  /* Баллы и количество мест в приложении не показываем */
  const cleanedAdmission = (program.admission ?? [])
    .map((group) => ({
      group: group.group,
      items: group.items
        /* Фраза о пороге без самого балла бессмысленна — убираем целиком */
        .filter(
          (item) =>
            !(
              /не менее|порог|минимальн|максимальн/i.test(item) &&
              /балл/i.test(item)
            ),
        )
        .map(stripScores)
        .filter((item) => item.length > 0 && !/балл/i.test(item)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <section aria-label={`${program.title} (${program.level})`}>
      <PixelButton
        type="button"
        onClick={onBack}
        className="min-h-11 px-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
        style={{ marginBottom: 24 }}
      >
        ← К направлениям подготовки/ специальности
      </PixelButton>

      <h2 className="mb-1 text-xl font-semibold">
        {program.title} {program.code}
      </h2>
      <p className="text-sm text-orange-700">
        {program.level}
        {program.profiles.length === 1 &&
          !isProfileRedundant(program, program.profiles[0]) &&
          ` — направленность: ${program.profiles[0]}`}
      </p>
      {isMultiProfile && (
        <div className="mt-6 mb-8">
          <PixelCard>
            <h3 className="mb-2 text-base font-medium text-stone-700">
              Направленности магистратуры
            </h3>
            <ul className="flex flex-col gap-2">
              {program.profileDetails.map((p) => {
                const active = p.name === selectedProfile?.name;
                const summary = profileSummary(p);
                return (
                  <li key={p.name}>
                    <button
                      type="button"
                      data-testid="profile-switch"
                      aria-current={active ? "true" : undefined}
                      onClick={() => onSelectProfile?.(p.name)}
                      className={`block w-full rounded-lg border-2 px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 ${
                        active
                          ? "border-orange-500 bg-orange-100"
                          : "border-stone-300 bg-white hover:border-orange-300 hover:bg-orange-50"
                      }`}
                    >
                      <span
                        className={`block text-sm font-medium ${
                          active ? "text-orange-900" : "text-stone-800"
                        }`}
                      >
                        {p.name}
                      </span>
                      {summary && (
                        <span className="mt-1 line-clamp-2 block text-xs text-stone-600">
                          {summary}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-stone-500">
              Выберите направленность — ниже появится её описание, дисциплины и
              компетенции. Формы и сроки обучения указаны в блоке с вариантами
              поступления.
            </p>
          </PixelCard>
        </div>
      )}
      {program.faculty && (
        <p className="text-sm text-stone-500">
          {program.faculty}
          {program.department && ` · ${program.department}`}
        </p>
      )}
      <ProgramFacts program={program} />

      <div className="flex flex-col gap-6">
        {!isMultiProfile &&
          program.profileDetails
            .filter((profile) => profile.headQuote)
            .map((profile) => (
              <blockquote
                key={profile.name}
                className="border-l-4 border-orange-300 pl-3 text-sm italic text-stone-600"
              >
                «{profile.headQuote}»
              </blockquote>
            ))}

        {program.admissionOptions && program.admissionOptions.length > 0 && (
          <Card title="Варианты поступления">
            <AdmissionOptions
              program={program}
              options={program.admissionOptions}
              notes={program.admissionNotes}
              activeProfile={activeProfile}
            />
          </Card>
        )}

        {cleanedAdmission.length > 0 && (
          <Card title="Вступительные испытания">
            <AdmissionGroups groups={cleanedAdmission} />
          </Card>
        )}

        {program.qualification && (
          <Card title="Квалификация и виды деятельности">
            <p className="text-sm text-stone-600">
              Квалификация выпускника: <strong>{program.qualification}</strong>
            </p>
            <ul className="mt-1 list-inside list-disc text-sm text-stone-600">
              {(program.activityTypes ?? []).map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            {program.qualificationDetails && (
              <ul className="mt-2 list-inside list-disc text-sm text-stone-600">
                {program.qualificationDetails.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
          </Card>
        )}

        {program.outcomes && (
          <Card title="Что я смогу после обучения?">
            <p className="text-sm text-stone-600">{program.outcomes}</p>
          </Card>
        )}

        {program.careers ? (
          <Card title="Карьерные перспективы">
            <Careers careers={program.careers} />
          </Card>
        ) : (
          program.pending.includes("Карьерные перспективы") && (
            <PendingSection title="Карьерные перспективы" />
          )
        )}

        {program.howItWorks && (
          <Card title="Как проходит обучение?">
            <Paragraphs items={program.howItWorks} />
          </Card>
        )}

        {program.disciplines ? (
          <Card title="Что я буду изучать?">
            <GroupList groups={program.disciplines} />
          </Card>
        ) : (
          program.pending.includes("Дисциплины") && (
            <PendingSection title="Дисциплины" />
          )
        )}

        {program.competencies ? (
          <Card title="Профессиональные компетенции">
            <GroupList groups={program.competencies} />
            {program.generalCompetencies && (
              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-medium text-orange-700">
                  Общие компетенции ({program.generalCompetencies.length})
                </summary>
                <ul className="mt-2 list-inside list-disc text-sm text-stone-600">
                  {program.generalCompetencies.map((ok) => (
                    <li key={ok}>{ok}</li>
                  ))}
                </ul>
              </details>
            )}
          </Card>
        ) : (
          program.pending.includes("Компетенции") && (
            <PendingSection title="Компетенции" />
          )
        )}

        {isMultiProfile && (
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-medium text-stone-700">
              {selectedProfile
                ? "О выбранной направленности"
                : "Направленности программы"}
            </h3>
            {shownProfiles.map((profile) => (
              <ProfileSection key={profile.name} profile={profile} />
            ))}
          </div>
        )}

        {program.head && (
          <Card title="Руководитель программы">
            <p className="text-sm font-medium text-stone-800">{program.head.name}</p>
            <p className="text-sm text-stone-500">{program.head.title}</p>
            {program.head.bio && (
              <p className="mt-1 text-sm text-stone-600">{program.head.bio}</p>
            )}
          </Card>
        )}

        {program.partners && (
          <Card title="Партнёры">
            <ul className="list-inside list-disc text-sm text-stone-600">
              {program.partners.map((partner) => (
                <li key={partner}>{partner}</li>
              ))}
            </ul>
          </Card>
        )}

        {program.sourceUrl && (
          <Card title="Официальная страница программы">
            <a
              href={program.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-orange-700 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              Открыть на сайте ПГУ им. Шолом-Алейхема
            </a>
            <p className="mt-1 text-xs text-stone-500">
              Учебные документы (ООП, стандарт, учебный план, практики) доступны на
              официальной странице.
            </p>
          </Card>
        )}

        <Card title="Связанные профессии">
          <ul className="flex flex-col gap-1">
            {related.map((profession) => (
              <li key={profession.id}>
                <button
                  type="button"
                  data-testid="related-profession-link"
                  onClick={() => onOpenProfession(profession.id)}
                  className="min-h-11 w-full rounded-lg px-2 text-left text-sm font-medium text-orange-700 underline decoration-orange-300 underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 hover:decoration-orange-500"
                >
                  {profession.title}
                </button>
              </li>
            ))}
            {related.length === 0 && (
              <li className="text-sm text-stone-500">
                Профессии для этой программы пока не добавлены.
              </li>
            )}
          </ul>
        </Card>
      </div>
    </section>
  );
}
