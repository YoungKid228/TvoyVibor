import PixelCard from "../components/PixelCard";
import zhProgram from "../data/program-zh.json";

type Section = {
  heading: string;
  paragraphs?: string[];
  quote?: string;
  items?: string[];
};

type ZhProgram = {
  id: string;
  code: string;
  title: string;
  university: string;
  location: string;
  duration: string;
  language: string;
  form: string;
  /** Официальная страница программы на сайте ПГУ (через переводчик Google) */
  sourceUrl: string;
  /** Контактное лицо по вопросам поступления */
  contact: { phone: string };
  sections: Section[];
  head: string;
  notice: string;
  noticeText: string;
  cta: string;
};

/**
 * Китайская версия страницы программы «Электронная коммерция» (38.04.01).
 * Текст — из перевода руководства, без правок.
 * Обучение в России идёт на русском языке — это указано в блоке о зачислении.
 */
export default function ChineseProgramPage() {
  const program = zhProgram as ZhProgram;

  return (
    <section aria-label={program.title}>
      <div className="flex flex-col gap-6">
        <PixelCard>
          <span className="block text-xs text-orange-700">
            {program.code} · 硕士（电子商务）
          </span>
          <h1 className="mt-1 text-xl font-semibold leading-snug">
            {program.title}
          </h1>

          <dl className="mt-3 flex flex-col gap-1 text-sm text-stone-600">
            <div>
              <dt className="inline font-medium text-stone-800">大学：</dt>{" "}
              <dd className="inline">{program.university}</dd>
            </div>
            <div>
              <dt className="inline font-medium text-stone-800">地点：</dt>{" "}
              <dd className="inline">{program.location}</dd>
            </div>
            <div>
              <dt className="inline font-medium text-stone-800">学制：</dt>{" "}
              <dd className="inline">{program.duration}</dd>
            </div>
            <div>
              <dt className="inline font-medium text-stone-800">语言：</dt>{" "}
              <dd className="inline">{program.language}</dd>
            </div>
            <div>
              <dt className="inline font-medium text-stone-800">形式：</dt>{" "}
              <dd className="inline">{program.form}</dd>
            </div>
          </dl>
        </PixelCard>

        {program.sections.map((section) => (
          <PixelCard key={section.heading}>
            <h2 className="text-base font-semibold text-stone-800">
              {section.heading}
            </h2>
            {section.paragraphs?.map((text) => (
              <p key={text} className="mt-2 text-sm text-stone-600">
                {text}
              </p>
            ))}
            {section.quote && (
              <blockquote className="mt-2 border-l-4 border-orange-300 pl-3 text-sm italic text-stone-600">
                «{section.quote}»
              </blockquote>
            )}
            {section.items && (
              <ul className="mt-2 list-inside list-disc text-sm text-stone-600">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </PixelCard>
        ))}

        <PixelCard>
          <p className="text-sm text-stone-600">{program.head}</p>
          <p className="mt-2 text-sm text-stone-600">
            招生咨询电话：{" "}
            <a
              href={`tel:${program.contact.phone}`}
              className="text-orange-700 underline underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              {program.contact.phone}
            </a>
          </p>
        </PixelCard>

        <PixelCard>
          <h2 className="text-base font-semibold text-stone-800">
            {program.notice}
          </h2>
          <p className="mt-2 text-sm text-stone-600">{program.noticeText}</p>
        </PixelCard>

        <PixelCard>
          <h2 className="text-base font-semibold text-stone-800">
            官方页面
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            在阿穆尔国立肖洛姆-阿莱汉姆大学（ПГУ）官方网站上查看“电子商务”硕士项目的全部信息：
          </p>
          <a
            href={program.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm text-orange-700 underline underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
          >
            打开官方招生页面
          </a>
        </PixelCard>

        <PixelCard>
          <p className="text-sm font-medium text-orange-800">{program.cta}</p>
        </PixelCard>
      </div>
    </section>
  );
}
