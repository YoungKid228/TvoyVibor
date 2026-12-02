import type { Profession, ProfessionDetail, Program } from "../types/test";
import { professionPhoto } from "../lib/professionPhotos";
import PixelButton from "../components/PixelButton";
import PixelCard from "../components/PixelCard";

type Props = {
  profession: Profession | undefined;
  detail: ProfessionDetail | undefined;
  program: Program | undefined;
  /** Программы подготовки, связанные с профессией (из блока «Связь с программами»). */
  relatedPrograms?: Program[];
  onBack: () => void;
  onOpenProgram: (programId: string) => void;
};

function PendingNote({ text }: { text: string }) {
  return (
    <p className="text-sm italic text-stone-400" data-testid="pending-section">
      {text}
    </p>
  );
}

/** Блок со списком: каждый пункт — с новой строки. */
function ListSection({
  title,
  items,
  pendingText,
}: {
  title: string;
  items: string[] | null | undefined;
  pendingText: string;
}) {
  return (
    <PixelCard>
      <h3 className="mb-2 text-base font-medium text-stone-700">{title}</h3>
      {items && items.length > 0 ? (
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-stone-600 marker:text-orange-500">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <PendingNote text={pendingText} />
      )}
    </PixelCard>
  );
}

/** Блок «Карьера»: старт, рост и альтернативные пути — отдельными списками. */
function CareerSection({
  career,
}: {
  career: ProfessionDetail["career"];
}) {
  const blocks: { title: string; items: string[] | undefined }[] = [
    { title: "Стартовые позиции", items: career?.start },
    { title: "Карьерный рост", items: career?.growth },
    { title: "Альтернативные пути", items: career?.alternatives },
  ];
  const filled = blocks.filter((b) => b.items && b.items.length > 0);
  return (
    <PixelCard>
      <h3 className="mb-2 text-base font-medium text-stone-700">Карьера</h3>
      {filled.length > 0 ? (
        <div className="flex flex-col gap-4">
          {filled.map((block) => (
            <div key={block.title}>
              <p className="mb-1 text-sm font-medium text-stone-700">
                {block.title}
              </p>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-stone-600 marker:text-orange-500">
                {block.items!.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <PendingNote text="Информация готовится — карьерные перспективы будут заполнены позже." />
      )}
    </PixelCard>
  );
}

export default function ProfessionPage({
  profession,
  detail,
  program,
  relatedPrograms = [],
  onBack,
  onOpenProgram,
}: Props) {
  if (!profession) {
    return (
      <p className="text-stone-600">
        Профессия не найдена.{" "}
        <button
          type="button"
          onClick={onBack}
          className="text-orange-700 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
        >
          В галерею
        </button>
      </p>
    );
  }

  const photo = professionPhoto(profession.id);

  // Программы из блока «Связь с программами»; если его нет — основная программа профессии.
  const linkedPrograms =
    relatedPrograms.length > 0
      ? relatedPrograms
      : program
        ? [program]
        : [];

  return (
    <section aria-label={profession.title}>
      <PixelButton
        type="button"
        onClick={onBack}
        className="min-h-11 px-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
        style={{ marginBottom: 24 }}
      >
        ← В галерею профессий
      </PixelButton>

      {photo && (
        <img
          src={photo}
          alt={profession.title}
          decoding="async"
          className="mb-4 w-full rounded-xl object-cover"
        />
      )}

      <h2 className="mb-1 text-xl font-semibold">{profession.title}</h2>
      {program && (
        <p className="mb-6 text-sm text-orange-700">
          {program.code} · {program.title} · {program.level}
          {program.profiles.length > 0 && ` — ${program.profiles.join(", ")}`}
        </p>
      )}

      <div className="flex flex-col gap-6">
        <PixelCard>
          <h3 className="mb-2 text-base font-medium text-stone-700">
            Описание профессии
          </h3>
          <p className="text-sm text-stone-600">{profession.description}</p>
        </PixelCard>

        <ListSection
          title="Задачи"
          items={detail?.tasks}
          pendingText="Информация готовится — задачи будут заполнены на основе материалов галереи профессий."
        />

        <ListSection
          title="Hard skills (профессиональные компетенции)"
          items={detail?.hardSkills}
          pendingText="Информация готовится — профессиональные компетенции будут заполнены позже."
        />

        <ListSection
          title="Soft skills (гибкие навыки)"
          items={detail?.softSkills}
          pendingText="Информация готовится — гибкие навыки будут заполнены позже."
        />

        <PixelCard>
          <h3 className="mb-2 text-base font-medium text-stone-700">
            Заработная плата в ЕАО
          </h3>
          {detail?.salary ? (
            <p className="text-sm text-stone-600">{detail.salary}</p>
          ) : (
            <PendingNote text="Информация готовится — данные о заработной плате в Еврейской автономной области будут добавлены позже." />
          )}
        </PixelCard>

        <CareerSection career={detail?.career ?? null} />

        <PixelCard>
          <h3 className="mb-2 text-base font-medium text-stone-700">
            Связь с программами в ПГУ им. Шолом-Алейхема
          </h3>
          {linkedPrograms.length > 0 ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-stone-600">
                Профессия осваивается в рамках программ подготовки:
              </p>
              {linkedPrograms.map((linked) => (
                <div key={linked.id} className="rounded-lg border border-stone-200 p-3">
                  <p className="text-sm font-medium">
                    {linked.code} · {linked.title} · {linked.level}
                  </p>
                  {linked.profiles.length > 0 && (
                    <p className="mt-1 text-sm text-stone-500">
                      {linked.profiles.join(", ")}
                    </p>
                  )}
                  <PixelButton
                    type="button"
                    variant="primary"
                    data-testid="open-program-link"
                    onClick={() => onOpenProgram(linked.id)}
                    className="min-h-11 px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
                    style={{ marginTop: 20 }}
                  >
                    Перейти к программе →
                  </PixelButton>
                </div>
              ))}
            </div>
          ) : (
            <PendingNote text="Связанная программа подготовки не указана." />
          )}
        </PixelCard>
      </div>
    </section>
  );
}
