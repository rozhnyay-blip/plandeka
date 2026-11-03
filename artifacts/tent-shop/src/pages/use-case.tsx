import { useEffect } from 'react';
import { Link, useParams } from 'wouter';
import { ArrowRight, Check, Ruler, ShieldCheck, Truck } from 'lucide-react';
import { useGetCatalog } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { TarpPreview } from '@/components/tarp-preview';
import { useCart, uah, fmtM } from '@/lib/cart';
import { PROD_URL, markNoIndex, setJsonLd, setPageMeta } from '@/lib/seo';
import { dims, sizePath } from '@/lib/sizes';

type UseCase = {
  title: string;
  seoTitle: string;
  description: string;
  intro: string[];
  minArea: number;
  maxArea: number;
  steps: [string, string][];
  faq: [string, string][];
};

type CatalogSize = {
  id: number;
  width: number;
  length: number;
  area: number;
  prices: { densityGrams: number; price: number; available: boolean }[];
};

const USE_CASES: Record<string, UseCase> = {
  prychepa: {
    title: 'Тент на причіп: як підібрати розмір',
    seoTitle: 'Тент на причіп купити — сірий PLANDEKA',
    description: 'Сірий тент PLANDEKA на причіп: розміри, щільність 120 і 160 г/м², ціни та доставка Новою Поштою по Україні.',
    intro: [
      'Тент PLANDEKA з металевими люверсами підходить для тимчасового накриття вантажу на легковому причепі та його захисту під час зберігання. На сторінці кожного розміру є ціна, площа, орієнтовна вага й кількість люверсів.',
      'Перед вибором виміряйте саме кузов причепа, а не його габарити разом із дишлом. Додайте запас на звис і кріплення з кожного боку. Потрібний запас залежить від висоти борту та способу фіксації.',
    ],
    minArea: 6,
    maxArea: 30,
    steps: [
      ['Виміряйте кузов', 'Запишіть довжину й ширину вантажної платформи та висоту борту.'],
      ['Додайте запас', 'Передбачте матеріал для бокового звису та натягування на гачки чи мотузку.'],
      ['Оберіть щільність', '120 г/м² — стандартний варіант; 160 г/м² — щільніший і важчий тент.'],
    ],
    faq: [
      ['Який розмір тента потрібен на причіп?', 'Відштовхуйтеся від розміру кузова та бажаного звису. Звірте фактичні габарити тента на сторінці товару; виробник допускає відхилення розміру ±5%.'],
      ['Яку щільність обрати для причепа?', 'У магазині є варіанти 120 і 160 г/м². Посилений варіант важчий; обирайте його, якщо це відповідає вашим умовам використання та кріплення.'],
      ['Чи можна закріпити тент за люверси?', 'Так, металеві люверси розміщені по периметру приблизно через метр. Натягуйте тент рівномірно й надійно фіксуйте вантаж.'],
    ],
  },
  drov: {
    title: 'Тент для дров: захист від дощу',
    seoTitle: 'Тент для дров купити — накриття PLANDEKA',
    description: 'Тент для дров PLANDEKA: як виміряти полінницю, обрати розмір і щільність. Сірі брезенти 120 та 160 г/м² з доставкою по Україні.',
    intro: [
      'Сірим тентом PLANDEKA можна накрити верх і боки полінниці, щоб захистити дрова від опадів. Армоване поліетиленове полотно з покриттям має металеві люверси по периметру для кріплення.',
      'Виміряйте довжину, ширину й висоту складених дров. Закладіть запас на звис та кріплення, але залиште можливість для провітрювання полінниці. Якщо сумніваєтеся між двома розмірами — зіставте площу й габарити тента на сторінках товарів.',
    ],
    minArea: 6,
    maxArea: 50,
    steps: [
      ['Заміряйте полінницю', 'Врахуйте довжину, глибину та висоту складених дров.'],
      ['Передбачте звис', 'Додайте матеріал для накриття верхньої частини й кріплення.'],
      ['Перевірте габарити', 'На картці тента вказані розмір, площа, ціна й орієнтовна вага.'],
    ],
    faq: [
      ['Чи підійде тент для дров на всю зиму?', 'Тент підходить для накриття дров. Результат залежить від правильного розміру, натягу та кріплення; не допускайте провисання, де може затримуватися вода.'],
      ['Який розмір брати на полінницю?', 'Виміряйте полінницю та додайте потрібний звис. Порівняйте ці габарити з розмірами тентів у каталозі.'],
      ['Чи треба накривати дрова з усіх боків?', 'Зазвичай накривають верх і боки, залишаючи вентиляцію там, де це потрібно для вашого способу зберігання.'],
    ],
  },
  sina: {
    title: 'Тент для сіна й соломи',
    seoTitle: 'Тент для сіна й соломи — купити PLANDEKA',
    description: 'Тенти PLANDEKA для накриття сіна й соломи: великі розміри, щільність 120/160 г/м², люверси по периметру та доставка по Україні.',
    intro: [
      'Для сіна й соломи важливо підібрати полотно з запасом за довжиною та шириною, щоб воно перекривало верх штабеля й мало місце для надійного кріплення. PLANDEKA має розміри від 2×3 до 15×20 м — конкретна наявність і ціна показані в каталозі.',
      'Перш ніж замовляти, виміряйте основу й висоту штабеля та визначте, з яких боків потрібен звис. Натягніть тент із нахилом, щоб вода не збиралася в заглибленнях, і закріпіть люверси від вітру.',
    ],
    minArea: 30,
    maxArea: 300,
    steps: [
      ['Виміряйте штабель', 'Порахуйте ширину, довжину та висоту накритої частини.'],
      ['Додайте матеріал на звис', 'Потрібен запас для боків і фіксації; його величина залежить від форми штабеля.'],
      ['Сплануйте кріплення', 'Розташуйте полотно з нахилом і закріпіть по периметру, щоб не утворювалися водяні кишені.'],
    ],
    faq: [
      ['Який тент взяти на сіно?', 'Потрібний розмір залежить від площі й висоти штабеля та необхідного звису. Зіставте виміри з розмірами в каталозі, а не лише з площею.'],
      ['Яка максимальна ширина й довжина?', 'У каталозі PLANDEKA є розміри від 2×3 до 15×20 м. Перевірте актуальну наявність на сторінках розмірів.'],
      ['Як закріпити тент на вулиці?', 'Використовуйте люверси по периметру, натягуйте полотно рівномірно й не залишайте місць, де може збиратися вода.'],
    ],
  },
  navisu: {
    title: 'Тент для навісу: полотно для каркаса',
    seoTitle: 'Тент для навісу купити — сіре полотно PLANDEKA',
    description: 'Сіре тентове полотно PLANDEKA для накриття готового каркаса навісу. Підбір розміру, щільності 120/160 г/м² і ціни.',
    intro: [
      'Тент PLANDEKA можна натягнути на підготовлений каркас як покривне полотно для тимчасового навісу. Металеві люверси по периметру дають змогу закріпити тент мотузкою або відповідними кріпленнями.',
      'Виміряйте каркас і врахуйте звис за його краями. Полотно не є самонесучою конструкцією: каркас, опори та кріплення мають бути придатні для ваших умов. Натягніть тент із нахилом, щоб на ньому не накопичувалася вода.',
    ],
    minArea: 12,
    maxArea: 150,
    steps: [
      ['Заміри каркаса', 'Врахуйте довжину й ширину площини, яку треба накрити.'],
      ['Додайте звис', 'Залиште запас для фіксації за краями каркаса.'],
      ['Перевірте опори', 'Тент — лише покривне полотно, а не заміна каркаса чи даху.'],
    ],
    faq: [
      ['Чи можна зробити повноцінний дах із тента?', 'Тент є покривним полотном для підготовленого каркаса, а не самонесучою покрівельною конструкцією. Переконайтеся, що каркас і кріплення розраховані на ваші умови.'],
      ['Як не допустити провисання?', 'Підбирайте розмір із запасом для натягу, рівномірно фіксуйте люверси й задайте нахил, щоб на полотні не стояла вода.'],
      ['Яку щільність обрати?', 'Доступні щільності 120 і 160 г/м². Порівняйте їхню вагу та ціну на сторінці потрібного розміру й врахуйте можливості каркаса.'],
    ],
  },
};

const CASE_LINKS = [
  { slug: 'prychepa', label: 'Тент на причіп' },
  { slug: 'drov', label: 'Тент для дров' },
  { slug: 'sina', label: 'Тент для сіна й соломи' },
  { slug: 'navisu', label: 'Тент для навісу' },
];

function suggestedSizes(useCase: UseCase, sizes: CatalogSize[]) {
  return sizes
    .filter((size) => size.area >= useCase.minArea && size.area <= useCase.maxArea)
    .sort((a, b) => a.area - b.area)
    .slice(0, 6);
}

export default function UseCasePage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const catalog = useGetCatalog();
  const { add } = useCart();
  const { toast } = useToast();
  const page = USE_CASES[slug];

  useEffect(() => {
    if (!page) {
      markNoIndex('Сторінку не знайдено | Тенти PLANDEKA');
      return;
    }
    if (!catalog.data) return;
    const path = `/tenty-dlia/${slug}`;
    setPageMeta({ title: page.seoTitle, description: page.description, path });
    const sizes = suggestedSizes(page, catalog.data.sizes);
    return setJsonLd('ld-use-case', [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Тенти PLANDEKA', item: `${PROD_URL}/` },
          { '@type': 'ListItem', position: 2, name: page.title, item: `${PROD_URL}${path}` },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: page.title,
        itemListElement: sizes.map((size, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: `Тент ${dims(size.width, size.length)}`,
          url: `${PROD_URL}${sizePath(size.width, size.length)}`,
        })),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: page.faq.map(([question, answer]) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      },
    ]);
  }, [catalog.data, page, slug]);

  if (!page) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-black">Сторінку не знайдено</h1>
        <Link href="/" className="mt-5 inline-flex rounded-sm bg-primary px-5 py-3 font-bold text-primary-foreground">До каталогу тентів</Link>
      </div>
    );
  }

  const sizes = catalog.data ? suggestedSizes(page, catalog.data.sizes) : [];

  return (
    <div>
      <section className="bg-secondary text-secondary-foreground">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:pb-16">
          <nav aria-label="Навігація" className="flex flex-wrap items-center gap-2 text-xs font-semibold opacity-70">
            <Link href="/" className="hover:text-accent">Тенти PLANDEKA</Link>
            <span aria-hidden="true">/</span>
            <span className="text-accent">{page.title}</span>
          </nav>
          <div className="mt-8 max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-sm border border-accent/40 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <span className="eyelet scale-75" /> Поради й підбір розміру
            </p>
            <h1 className="font-display mt-4 text-[2.35rem] font-black leading-tight sm:text-5xl">{page.title}</h1>
            <div className="mt-5 space-y-3 text-base opacity-80 sm:text-lg">
              {page.intro.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-6xl px-4">
        <div className="grid gap-4 md:grid-cols-3">
          {page.steps.map(([title, text], index) => {
            const Icon = index === 0 ? Ruler : index === 1 ? Check : ShieldCheck;
            return (
              <article key={title} className="rounded-sm border-2 border-border bg-card p-5">
                <div className="flex items-center justify-between">
                  <Icon className="h-6 w-6 text-primary" />
                  <span className="font-num text-3xl font-bold text-primary/40">0{index + 1}</span>
                </div>
                <h2 className="font-display mt-4 text-xl font-black">{title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-6xl px-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-num text-sm font-bold text-primary">РОЗМІРИ Й ЦІНИ</p>
            <h2 className="font-display mt-2 text-3xl font-black">Тенти для цього завдання</h2>
          </div>
          <Link href="/#catalog" className="inline-flex items-center gap-2 font-bold text-primary underline underline-offset-4">
            Усі розміри <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {catalog.isLoading ? (
          <p className="mt-6 text-muted-foreground">Завантажуємо актуальні розміри та ціни…</p>
        ) : catalog.isError ? (
          <p role="alert" className="mt-6 text-destructive">Не вдалося завантажити каталог. Оновіть сторінку, щоб побачити актуальні ціни.</p>
        ) : sizes.length ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sizes.map((size) => {
              const prices = size.prices.filter((price) => price.available);
              const lowest = Math.min(...(prices.length ? prices : size.prices).map((price) => price.price));
              return (
                <article key={size.id} className="rounded-sm border-2 border-border bg-card p-5">
                  <div className="grid h-32 place-items-center overflow-hidden rounded-sm bg-muted/50 [&_svg]:max-h-full [&_svg]:max-w-full">
                    <TarpPreview w={size.width} l={size.length} maxSize={96} />
                  </div>
                  <Link href={sizePath(size.width, size.length)} className="font-display mt-4 block text-xl font-black hover:text-primary">
                    Тент {fmtM(size.width)}×{fmtM(size.length)} м
                  </Link>
                  <p className="mt-1 text-sm text-muted-foreground">{fmtM(size.area)} м² · ціна за весь тент від</p>
                  <p className="font-num mt-1 text-3xl font-bold text-primary">{uah(lowest)}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {size.prices.map((price) => (
                      <span key={price.densityGrams} className="rounded-sm bg-muted px-2.5 py-1.5 text-xs font-semibold">
                        {price.densityGrams} г/м² · {price.available ? uah(price.price) : 'немає'}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {size.prices.map((price) => (
                      <button
                        key={price.densityGrams}
                        type="button"
                        disabled={!price.available}
                        onClick={() => {
                          add(size.id, price.densityGrams);
                          toast({ title: `Тент ${fmtM(size.width)}×${fmtM(size.length)} м додано`, description: `${price.densityGrams} г/м² · ${uah(price.price)}` });
                        }}
                        className="rounded-sm border-2 border-secondary px-2 py-2 text-xs font-bold transition hover:bg-secondary hover:text-secondary-foreground disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {price.available ? `Обрати ${price.densityGrams}` : `${price.densityGrams} — немає`}
                      </button>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-6 rounded-sm bg-muted p-4 text-sm text-muted-foreground">
            У цьому діапазоні зараз немає відповідного розміру. Перегляньте повний каталог або зателефонуйте — допоможемо звірити виміри.
          </p>
        )}
        <div className="mt-6 flex items-start gap-3 rounded-sm bg-secondary p-4 text-sm text-secondary-foreground">
          <Truck className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
          <p>Відправляємо Новою Поштою по Україні. Вартість доставки оплачується перевізнику за його чинним тарифом.</p>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-3xl px-4">
        <p className="font-num text-sm font-bold text-primary">ПОШИРЕНІ ЗАПИТАННЯ</p>
        <h2 className="font-display mt-2 text-3xl font-black">Що варто врахувати</h2>
        <div className="mt-5 divide-y divide-border border-y border-border">
          {page.faq.map(([question, answer]) => (
            <article key={question} className="py-4">
              <h3 className="font-bold">{question}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{answer}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto my-14 max-w-6xl px-4">
        <h2 className="font-display text-2xl font-black">Інші способи використання</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {CASE_LINKS.filter((item) => item.slug !== slug).map((item) => (
            <Link key={item.slug} href={`/tenty-dlia/${item.slug}`} className="rounded-sm border-2 border-border px-4 py-2 text-sm font-semibold transition hover:border-primary hover:text-primary">
              {item.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
