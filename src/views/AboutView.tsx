import { Logo } from '../components/Logo';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookIcon,
  CheckIcon,
  ClockIcon,
  CodeIcon,
  DownloadIcon,
  LinkIcon,
  PencilIcon,
  SparkIcon,
} from '../components/Icons';

const FEATURES = [
  {
    title: 'Импорт и валидация',
    text: 'Course Blueprint v1, мягкий разбор ответа модели, ошибки с путём до поля и автоисправление типичных поломок.',
    icon: <LinkIcon className="h-4 w-4" />,
  },
  {
    title: 'Материал по частям',
    text: 'Каркас отдельно, уроки отдельно: промпт на один урок экономит лимиты бесплатных нейросетей.',
    icon: <SparkIcon className="h-4 w-4" />,
  },
  {
    title: 'Уроки и тесты',
    text: 'Отдельные страницы уроков, предыдущий и следующий, тесты с проверкой, пояснениями и проходным баллом.',
    icon: <BookIcon className="h-4 w-4" />,
  },
  {
    title: 'Календарь',
    text: 'Автоматический план на месяц, перенос уроков перетаскиванием и предварительный план на будущие месяцы.',
    icon: <ClockIcon className="h-4 w-4" />,
  },
  {
    title: 'Заметки и блоки',
    text: 'Заметки к курсу и уроку, собственные Markdown-блоки, которые попадают в экспорт.',
    icon: <PencilIcon className="h-4 w-4" />,
  },
  {
    title: 'Экспорт',
    text: 'JSON без внутренних полей и Markdown с чекбоксами, прогрессом и материалами. Без lock-in.',
    icon: <DownloadIcon className="h-4 w-4" />,
  },
];

const PRINCIPLES = [
  'Гостевой режим хранит данные в браузере; аккаунтная синхронизация подключается по желанию.',
  'Открытый формат: курс можно выгрузить и перенести в другой инструмент.',
  'Платформа не зависит от конкретной модели — подойдёт любая, включая бесплатную.',
];

const STACK = ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS 4', 'marked', 'DOMPurify', 'localStorage'];

export function AboutView() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
      <a
        href="#/"
        className="inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-ink"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" />
        На главную
      </a>

      <header className="mt-8">
        <div className="flex items-center gap-3">
          <Logo className="h-10 w-10" />
          <div>
            <p className="text-[10px] text-muted">О проекте · v0.1.0</p>
            <h1 className="mt-1 font-display text-4xl leading-none tracking-tight sm:text-5xl">
              Coursewright
            </h1>
          </div>
        </div>

        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
          Личный учебный трекер, который превращает план из нейросети в курс: модули, уроки,
          тесты, прогресс и календарь. Гостевой режим не требует регистрации; синхронизация через
          Supabase подключается по желанию.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="#/import"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-on-accent transition hover:bg-accent-strong"
          >
            Импортировать курс
            <ArrowRightIcon className="h-4 w-4" />
          </a>
          <a
            href="https://github.com/ck3drz/Coursewright"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium transition hover:border-accent/40 hover:bg-accent-soft/50"
          >
            <CodeIcon className="h-4 w-4 text-muted" />
            Исходный код
          </a>
          <a
            href="#/format"
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium transition hover:border-accent/40 hover:bg-accent-soft/50"
          >
            Формат
          </a>
        </div>
      </header>

      <section className="mt-12 border-t border-line pt-8">
        <h2 className="font-display text-2xl tracking-tight">Зачем это</h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
          <p>
            Нейросети хорошо составляют учебные планы и плохо их хранят. План остаётся текстом в
            чате: к нему не вернуться, по нему не видно прогресса, а через неделю уже непонятно, с
            чего продолжать. Заметки и таблицы дают страницу, но не структуру; полноценная LMS
            слишком тяжёлая для личного трека.
          </p>
          <p>
            Coursewright занимает промежуточное место: принимает план от любой модели в открытом
            JSON-формате и превращает его в лёгкий личный курс. Ценность не в «ещё одной нейросети»,
            а в структуре, следующем шаге и возвращаемости.
          </p>
        </div>
      </section>

      <section className="mt-12 border-t border-line pt-8">
        <h2 className="font-display text-2xl tracking-tight">Что внутри</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex items-center gap-2 text-accent">
                {feature.icon}
                <h3 className="text-sm font-medium text-ink">{feature.title}</h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12 border-t border-line pt-8">
        <h2 className="font-display text-2xl tracking-tight">Принципы</h2>
        <ul className="mt-4 space-y-3">
          {PRINCIPLES.map((principle) => (
            <li key={principle} className="flex gap-2.5 text-sm leading-relaxed text-muted">
              <CheckIcon className="mt-1 h-4 w-4 shrink-0 text-accent" />
              <span>{principle}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 border-t border-line pt-8">
        <h2 className="font-display text-2xl tracking-tight">Технологии</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Небольшое клиентское SPA. Гостевое состояние и локальная копия аккаунта хранятся в
          localStorage; вошедшие пользователи синхронизируют библиотеку через Supabase. Сборка —
          статические файлы.
        </p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {STACK.map((item) => (
            <li
              key={item}
              className="rounded-full border border-line bg-surface px-3 py-1.5 font-mono text-[11px] text-muted"
            >
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 border-t border-line pt-8">
        <h2 className="font-display text-2xl tracking-tight">Статус и ограничения</h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
          <p>
            Это учебный проект для себя и портфолио: продуктовая идея, дизайн, фронтенд, тесты и
            документация. Версия 0.1.0.
          </p>
          <p>
            Без аккаунта прогресс и заметки хранятся в одном браузере и не синхронизируются между
            устройствами; после входа их можно синхронизировать через Supabase. Платформа проверяет
            структуру курса, но не истинность материалов — качество контента зависит от модели.
            Напоминаний и ручного планирования пока нет: календарь строится автоматически.
          </p>
        </div>
      </section>

      <section className="mt-12 rounded-xl border border-accent/25 bg-accent-soft/35 p-6">
        <h2 className="font-display text-2xl tracking-tight">Попробовать</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Откройте демо-курс или импортируйте свой план — для этого не нужны аккаунт и сервер.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a
            href="#/demo"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-on-accent transition hover:bg-accent-strong"
          >
            Открыть демо
            <ArrowRightIcon className="h-4 w-4" />
          </a>
          <a
            href="#/format"
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium transition hover:border-accent/40"
          >
            Посмотреть формат
          </a>
        </div>
      </section>
    </div>
  );
}
