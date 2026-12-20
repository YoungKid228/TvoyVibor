import PixelCard from "../components/PixelCard";
import SpecialText from "../components/SpecialText";
import ImageStackCarousel, {
  type StackPhoto,
} from "../components/ImageStackCarousel";

/** Базовый путь приложения (для GitHub Pages — подпапка /<repo>/) */
const BASE = import.meta.env.BASE_URL;

/**
 * Новые фотографии клуба. Имена файлов заданы заказчиком и содержат
 * название экскурсии; подписи под фото написаны в таком же стиле —
 * «название экскурсии — краткое описание».
 */
const clubPhotos: StackPhoto[] = [
  {
    src: `${BASE}club/Экспертная встреча в центре «Мой бизнес» ЕАО.jpg`,
    alt: "Экспертная встреча в центре «Мой бизнес» ЕАО — участники клуба за круглым столом",
  },
  {
    src: `${BASE}club/Экскурсия  в автосервис «Мотор».jpg`,
    alt: "Экскурсия в автосервис «Мотор» — участники клуба в цехе автосервиса",
  },
  {
    src: `${BASE}club/Экскурсия  по фабрике Сигнальная.jpg`,
    alt: "Экскурсия по фабрике «Сигнальная» — участники клуба среди рулонов ткани",
  },
  {
    src: `${BASE}club/Экскурсия в Мясодвор.jpg`,
    alt: "Экскурсия в «Мясодвор» — участники клуба в халатах на предприятии",
  },
  {
    src: `${BASE}club/Экскурсия в колбасный завод Бридер.jpg`,
    alt: "Экскурсия в колбасный завод «Бридер» — общая фотография участников в халатах",
  },
  {
    src: `${BASE}club/Экскурсия в студии кератина Mono.jpg`,
    alt: "Экскурсия в студию кератина Mono — участники клуба в студии",
  },
  {
    src: `${BASE}club/Экспертная встреча в центре «Мой бизнес» ЕАО (2).jpg`,
    alt: "Экспертная встреча в центре «Мой бизнес» ЕАО — групповое фото у стены центра",
  },
  {
    src: `${BASE}club/экскурсии в «ORIFLAME» jpg.jpg`,
    alt: "Экскурсия в «ORIFLAME» — участники клуба с каталогами у логотипа компании",
  },
  {
    src: `${BASE}club/экскурсии в автошколу ПрофиДВ.jpg`,
    alt: "Экскурсия в автошколу «ПрофиДВ» — участники клуба в учебном классе",
  },
  {
    src: `${BASE}club/экскурсии в спортивном клубе «Getfit».jpg`,
    alt: "Экскурсия в спортивный клуб «Getfit» — участники клуба в тренажёрном зале",
  },
];

/** Подписи под фотографиями — в едином стиле: название экскурсии и суть. */
const photoCaptions: string[] = [
  "Экспертная встреча в центре «Мой бизнес» ЕАО — первые ориентиры для разработки методики.",
  "Экскурсия в автосервис «Мотор» — изнутри бизнеса по ремонту и обслуживанию автомобилей.",
  "Экскурсия по фабрике «Сигнальная» — знакомство с производством и ассортиментом тканей.",
  "Экскурсия в «Мясодвор» — как устроено производство и контроль качества на предприятии.",
  "Экскурсия в колбасный завод «Бридер» — традиции колбасного дела и стандарты производства.",
  "Экскурсия в студию кератина Mono — мастерская, где рождаются идеи и новые проекты.",
  "Экспертная встреча в центре «Мой бизнес» ЕАО — обсуждение методики и поддержки предпринимателей.",
  "Экскурсия в «ORIFLAME» — знакомство с брендом и возможностями работы в сфере красоты.",
  "Экскурсия в автошколу «ПрофиДВ» — как учат водительскому делу и дорожной безопасности.",
  "Экскурсия в спортивный клуб «Getfit» — фитнес-бизнес изнутри и атмосфера команды.",
];

const partners: { name: string; role: string }[] = [
  {
    name: "Центр оказания услуг «Мой бизнес» ЕАО",
    role: "Предоставление консультаций, регистрация бизнеса, поддержка начинающих предпринимателей",
  },
  {
    name: "Инвестиционное агентство ЕАО",
    role: "Экспертиза региональных инвестиционных проектов",
  },
  {
    name: "Банки-партнёры региона (Сбер, ВТБ)",
    role: "Финансовая грамотность, экспертная оценка бизнес-планов",
  },
  {
    name: "Предпринимательское сообщество «Опора России» / «Деловая Россия» в ЕАО",
    role: "Предоставление менторов и баз практики",
  },
];

export default function ClubPage() {
  return (
    <section
      aria-label="Клуб молодого предпринимателя"
      className="flex flex-col gap-6"
    >
      <SpecialText className="mb-1 text-2xl font-bold sm:text-3xl">
        Клуб молодого предпринимателя
      </SpecialText>
      <p className="text-sm font-medium text-orange-700">
        «От смелой студенческой идеи — к реальному действующему бизнесу!»
      </p>

      <PixelCard>
        <h3 className="mb-1 text-base font-medium text-stone-700">
          Партнёры клуба
        </h3>
        <ul className="flex flex-col gap-2">
          {partners.map((partner) => (
            <li key={partner.name}>
              <p className="text-sm font-medium text-stone-800">
                {partner.name}
              </p>
              <p className="text-sm text-stone-600">{partner.role}</p>
            </li>
          ))}
        </ul>
      </PixelCard>

      <PixelCard>
        <h3 className="mb-2 text-base font-medium text-stone-700">
          Контакты и вступление в клуб
        </h3>
        <p className="text-sm text-stone-600">
          Локация: ПГУ им. Шолом-Алейхема, Главный корпус, ул. Широкая 70,
          аудитория 209 (коворкинг-зона).
        </p>
        <p className="mt-1 text-sm text-stone-600">
          Для кого: студенты СПО и ВО всех факультетов и курсов.
        </p>
        <p className="mt-1 text-sm text-stone-600">
          Как стать резидентом: заполнить анкету в сообществе клуба или
          обратиться в Управление по внеучебной работе и молодёжной политике
          ПГУ.
        </p>
      </PixelCard>

      <PixelCard>
        <h3 className="mb-2 text-base font-medium text-stone-700">
          Сообщество клуба
        </h3>
        <p className="mb-3 text-sm text-stone-600">
          Анонсы встреч, воркшопов и хакатонов, заявки на участие и записи —
          в сообществе клуба молодого предпринимателя в мессенджере MAX.
        </p>
        <a
          href="https://max.ru/id7901009072_gos3"
          target="_blank"
          rel="noopener noreferrer"
          data-testid="club-community-link"
          className="inline-flex min-h-11 items-center justify-center rounded-xl border-2 border-orange-700 bg-orange-500 px-4 text-sm font-medium text-orange-50 shadow-[0_4px_0_0_#e35f00] transition-colors hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
        >
          Перейти в сообщество MAX →
        </a>
      </PixelCard>

      <PixelCard>
        <h3 className="mb-2 text-base font-medium text-stone-700">
          Клуб в фотографиях
        </h3>
        <ImageStackCarousel photos={clubPhotos} captions={photoCaptions} />
      </PixelCard>
    </section>
  );
}
