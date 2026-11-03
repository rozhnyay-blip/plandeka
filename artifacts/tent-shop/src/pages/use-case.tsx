import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { ArrowRight, PhoneCall, Ruler, ShieldCheck, Truck } from 'lucide-react';
import { useGetCatalog } from '@workspace/api-client-react';
import { TarpPreview } from '@/components/tarp-preview';
import { useCart, uah, fmtM, photo } from '@/lib/cart';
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
  const [, navigate] = useLocation();
  const [showMobileOrder, setShowMobileOrder] = useState(false);
  const page = USE_CASES[slug];

  useEffect(() => {
    const hero = document.getElementById('usecase-hero');
    if (!hero) return;
    const observer = new IntersectionObserver(([entry]) => setShowMobileOrder(!entry.isIntersecting), { threshold: 0 });
    observer.observe(hero);
    return () => observer.disconnect();
  }, [slug]);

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
  const catalogSizes = [...(catalog.data?.sizes ?? [])].sort((a, b) => a.area - b.area);
  const smallest = catalogSizes[0];
  const largest = catalogSizes[catalogSizes.length - 1];
  const catalogRange = smallest && largest
    ? `${fmtM(smallest.width)}×${fmtM(smallest.length)}–${fmtM(largest.width)}×${fmtM(largest.length)} м`
    : 'Переглянути каталог';
  const orderSize = (sizeId: number, densityGrams: number) => {
    add(sizeId, densityGrams);
    navigate('/checkout');
  };

  return (
    <div className="pb-20 lg:pb-0">
      <section id="usecase-hero" className="bg-secondary text-secondary-foreground">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-5 sm:pb-14">
          <nav aria-label="Навігаційний шлях" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-secondary-foreground/65">
            <Link href="/" data-testid="link-usecase-home" className="transition hover:text-accent">Тенти PLANDEKA</Link>
            <span aria-hidden="true">/</span>
            <span className="text-accent">{page.title}</span>
          </nav>
          <div className="mt-7 grid items-center gap-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-12">
            <div>
              <p className="inline-flex items-center gap-2 border border-accent/40 px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-accent">
                <span className="eyelet scale-75" /> Практичний підбір тента
              </p>
              <h1 className="font-display mt-5 max-w-2xl text-[2.2rem] font-black leading-[1.07] sm:text-5xl">{page.title}</h1>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-secondary-foreground/80 sm:text-base">{page.intro[0]}</p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a href="#sizes" data-testid="button-usecase-sizes" className="inline-flex min-h-12 items-center gap-2 bg-primary px-5 py-3 text-sm font-extrabold text-primary-foreground transition hover:-translate-y-0.5">
                  Підібрати розмір <ArrowRight className="h-4 w-4" />
                </a>
                <a href="tel:+380966076787" data-testid="link-usecase-phone" className="inline-flex min-h-12 items-center gap-2 border border-secondary-foreground/25 px-4 py-3 text-sm font-bold transition hover:border-accent hover:text-accent">
                  <PhoneCall className="h-4 w-4 text-accent" /> 096 607 67 87
                </a>
              </div>
              <p className="mt-4 text-xs text-secondary-foreground/55">Ціни й наявність завантажуються з актуального каталогу.</p>
            </div>
            <figure className="relative m-0 overflow-hidden bg-[#eeece5]">
              <img
                src={photo('IMG_9193.jpeg')}
                alt="Сірий тент PLANDEKA з металевими люверсами та посиленими кутами"
                width={1242}
                height={1218}
                fetchPriority="high"
                className="aspect-[1.2] w-full object-cover object-center sm:aspect-[1.45] lg:aspect-[1.18]"
              />
              <figcaption className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-4 bg-secondary/95 px-4 py-3 text-secondary-foreground sm:inset-x-4 sm:bottom-4">
                <span className="font-display text-sm font-bold">Сіре тентове полотно PLANDEKA</span>
                <span className="text-right text-[10px] text-secondary-foreground/70">Фото товару<br />PLANDEKA</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section aria-label="Коротко про товар" className="mx-auto grid max-w-6xl grid-cols-1 bg-accent text-accent-foreground sm:grid-cols-3">
        <div className="flex items-center gap-3 border-b border-secondary/15 px-5 py-4 sm:border-b-0 sm:border-r">
          <Ruler className="h-5 w-5 shrink-0" /><p className="text-xs font-bold"><span className="block text-sm">Розміри з каталогу</span><span className="font-normal opacity-75">{catalogRange}</span></p>
        </div>
        <div className="flex items-center gap-3 border-b border-secondary/15 px-5 py-4 sm:border-b-0 sm:border-r">
          <ShieldCheck className="h-5 w-5 shrink-0" /><p className="text-xs font-bold"><span className="block text-sm">Два варіанти щільності</span><span className="font-normal opacity-75">120 та 160 г/м²</span></p>
        </div>
        <div className="flex items-center gap-3 px-5 py-4">
          <Truck className="h-5 w-5 shrink-0" /><p className="text-xs font-bold"><span className="block text-sm">Нова Пошта</span><span className="font-normal opacity-75">Доставка по Україні</span></p>
        </div>
      </section>

      <section id="how-to-choose" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14 sm:py-20">
        <div className="mb-7 grid gap-3 sm:grid-cols-[1fr_.7fr] sm:items-end">
          <div><p className="font-num text-[11px] font-bold tracking-wider text-primary">01 / ПЕРЕД ВИБОРОМ</p><h2 className="font-display mt-2 text-2xl font-black sm:text-4xl">Як підібрати розмір</h2></div>
          <p className="m-0 text-sm leading-6 text-muted-foreground">{page.intro[1]}</p>
        </div>
        <div className="grid gap-0 border-y border-border md:grid-cols-3">
          {page.steps.map(([title, text], index) => {
            const Icon = index === 0 ? Ruler : index === 1 ? ArrowRight : ShieldCheck;
            return (
              <article key={title} className="border-b border-border py-5 md:border-b-0 md:px-5 md:py-6 md:first:pl-0 md:last:pr-0 md:[&+article]:border-l md:[&+article]:pl-5">
                <div className="flex items-center justify-between text-primary"><Icon className="h-5 w-5" /><span className="font-num text-sm font-bold">0{index + 1}</span></div>
                <h3 className="font-display mt-4 text-lg font-black">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section id="sizes" className="scroll-mt-20 bg-muted/70 py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-6 grid gap-4 sm:grid-cols-[1fr_.7fr] sm:items-end">
            <div><p className="font-num text-[11px] font-bold tracking-wider text-primary">02 / РОЗМІРИ Й ЦІНИ</p><h2 className="font-display mt-2 text-2xl font-black sm:text-4xl">Оберіть тент для вашого завдання</h2></div>
            <p className="m-0 text-sm leading-6 text-muted-foreground">Ціна вказана за весь тент. Зіставте габарити з вашими замірами й врахуйте запас на звис та кріплення.</p>
          </div>
          <div className="mb-5 flex flex-wrap gap-2 text-[11px] font-bold">
            <span className="border border-border bg-card px-3 py-2">120 г/м² · легший варіант</span>
            <span className="border border-border bg-card px-3 py-2">160 г/м² · щільніший і важчий</span>
          </div>
          {catalog.isLoading ? (
            <p role="status" className="border border-border bg-card p-5 text-sm text-muted-foreground">Завантажуємо актуальні розміри та ціни…</p>
          ) : catalog.isError ? (
            <p role="alert" className="border border-destructive/30 bg-card p-5 text-sm text-destructive">Не вдалося завантажити каталог. Оновіть сторінку, щоб побачити актуальні ціни.</p>
          ) : sizes.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sizes.map((size) => {
                const availablePrices = size.prices.filter((price) => price.available);
                const lowest = Math.min(...(availablePrices.length ? availablePrices : size.prices).map((price) => price.price));
                return (
                  <article key={size.id} data-testid={`card-usecase-size-${size.id}`} className="flex flex-col border border-border bg-card p-4 transition duration-200 hover:-translate-y-1 hover:border-primary/60 hover:shadow-lg sm:p-5">
                    <div className="grid h-28 place-items-center overflow-hidden bg-muted/45 [&_svg]:max-h-full [&_svg]:max-w-full">
                      <TarpPreview w={size.width} l={size.length} maxSize={90} />
                    </div>
                    <div className="mt-4 flex items-start justify-between gap-3">
                      <div>
                        <Link href={sizePath(size.width, size.length)} data-testid={`link-usecase-size-${size.id}`} className="font-display block text-lg font-black transition hover:text-primary">
                          Тент {fmtM(size.width)}×{fmtM(size.length)} м
                        </Link>
                        <p className="mt-1 text-xs text-muted-foreground">{fmtM(size.area)} м² · ціна за весь тент</p>
                      </div>
                      <span className="shrink-0 bg-muted px-2 py-1 font-num text-[10px] font-bold text-muted-foreground">Від {uah(lowest)}</span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      {size.prices.map((price) => (
                        <button
                          key={price.densityGrams}
                          type="button"
                          disabled={!price.available}
                          onClick={() => orderSize(size.id, price.densityGrams)}
                          data-testid={`button-order-${size.id}-${price.densityGrams}`}
                          className="min-h-14 border border-secondary/25 px-2 py-2 text-left transition hover:border-primary hover:bg-primary/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <span className="flex items-center justify-between gap-1 text-[10px] font-bold">
                            {price.densityGrams} г/м²
                            {price.available ? <ArrowRight className="h-3.5 w-3.5 text-primary" /> : <span className="text-muted-foreground">Немає</span>}
                          </span>
                          <span className="font-num mt-1 block text-xs font-bold">{price.available ? uah(price.price) : 'Немає в наявності'}</span>
                        </button>
                      ))}
                    </div>
                    <p className="mt-3 text-[10px] leading-5 text-muted-foreground">Натисніть на ціну, щоб перейти одразу до оформлення замовлення.</p>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="border border-border bg-card p-5 text-sm text-muted-foreground">
              У цьому діапазоні зараз немає відповідного розміру. Перегляньте повний каталог або зателефонуйте — допоможемо звірити виміри.
            </p>
          )}
          <div className="mt-5 flex items-start gap-3 bg-secondary p-4 text-sm text-secondary-foreground">
            <Truck className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <p className="m-0 leading-6">Відправляємо Новою Поштою по Україні. Вартість доставки оплачується перевізнику за його чинним тарифом.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-14 sm:py-20 lg:grid-cols-[.8fr_1.2fr] lg:gap-14">
        <figure className="relative m-0 overflow-hidden bg-muted">
          <img src={photo('IMG_9189.jpeg')} alt="Приклади використання сірого тента PLANDEKA для дров, причепа та накриття" width={1242} height={1216} loading="lazy" decoding="async" className="w-full object-cover" />
          <figcaption className="absolute inset-x-3 bottom-3 bg-secondary/90 px-4 py-3 text-xs font-bold text-secondary-foreground">Реальні приклади використання тента</figcaption>
        </figure>
        <div>
          <p className="font-num text-[11px] font-bold tracking-wider text-primary">03 / ПЕРЕВІРТЕ ПЕРЕД ЗАМОВЛЕННЯМ</p>
          <h2 className="font-display mt-2 text-2xl font-black sm:text-4xl">Зверніть увагу на габарити й кріплення</h2>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">Виробник указує допуск розміру ±5%. Розподіляйте натяг рівномірно, використовуйте люверси по периметру й не залишайте місць, де може затримуватися вода.</p>
          <a href="tel:+380966076787" data-testid="link-usecase-contact" className="mt-5 inline-flex items-center gap-2 font-bold text-primary underline decoration-primary/40 underline-offset-4">
            Є питання щодо розміру? <PhoneCall className="h-4 w-4" /> 096 607 67 87
          </a>
        </div>
      </section>

      <section id="faq" className="scroll-mt-20 bg-muted/70 py-14 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-7 px-4 lg:grid-cols-[.7fr_1.3fr] lg:gap-14">
          <div><p className="font-num text-[11px] font-bold tracking-wider text-primary">04 / ПОШИРЕНІ ЗАПИТАННЯ</p><h2 className="font-display mt-2 text-2xl font-black sm:text-4xl">Перед вибором</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">Короткі відповіді про розмір, щільність і використання тента.</p></div>
          <div className="border-t border-border">
            {page.faq.map(([question, answer], index) => (
              <details key={question} className="group border-b border-border">
                <summary data-testid={`summary-usecase-faq-${slug}-${index + 1}`} className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-sm font-bold marker:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                  {question}
                  <ArrowRight className="h-4 w-4 shrink-0 text-primary transition group-open:rotate-90" />
                </summary>
                <p className="m-0 max-w-2xl pb-5 pr-8 text-sm leading-6 text-muted-foreground">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="font-num text-[11px] font-bold tracking-wider text-primary">ДАЛІ ОБРАТИ</p><h2 className="font-display mt-2 text-xl font-black sm:text-2xl">Інші способи використання</h2></div>
          <Link href="/#catalog" data-testid="link-usecase-all-sizes" className="inline-flex items-center gap-2 text-sm font-bold text-primary underline underline-offset-4">Усі тенти <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <nav aria-label="Інші сторінки про тенти" className="mt-4 flex flex-wrap gap-2">
          {CASE_LINKS.filter((item) => item.slug !== slug).map((item) => (
            <Link key={item.slug} href={`/tenty-dlia/${item.slug}`} data-testid={`link-usecase-related-${item.slug}`} className="border border-border bg-card px-3 py-2 text-xs font-bold transition hover:border-primary hover:text-primary">
              {item.label}
            </Link>
          ))}
        </nav>
      </section>

      {showMobileOrder && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-secondary-foreground/10 bg-secondary/95 px-4 pb-[max(.6rem,env(safe-area-inset-bottom))] pt-2 text-secondary-foreground shadow-[0_-8px_24px_rgba(0,0,0,.14)] lg:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div><span className="block text-[10px] text-secondary-foreground/60">Тент PLANDEKA</span><span className="block text-xs font-bold">Розміри й ціни в каталозі</span></div>
            <a href="#sizes" data-testid="button-usecase-mobile-sizes" className="inline-flex min-h-10 items-center gap-2 bg-accent px-4 text-xs font-extrabold text-accent-foreground">Підібрати <ArrowRight className="h-3.5 w-3.5" /></a>
          </div>
        </div>
      )}
    </div>
  );
}
