import { useEffect, useMemo, useRef, useState } from 'react';
import { track } from '@/lib/analytics';
import { Link, useLocation } from 'wouter';
import { ArrowRight, Check, Droplets, Package, Truck, Wallet, RotateCcw, Ruler, PhoneCall } from 'lucide-react';
import {
  useGetCatalog,
  useGetCatalogSummary,
  getGetCatalogQueryKey,
  getGetCatalogSummaryQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useCart, uah, photo, fmtM } from '@/lib/cart';
import { setProductJsonLd } from '@/lib/seo';
import { TarpPreview } from '@/components/tarp-preview';
import { densityPath } from '@/lib/sizes';

const USES = [
  ['Дрова', 'Поленниця суха до весни'],
  ['Сіно', 'Тюки не мокнуть і не преють'],
  ['Будматеріали', 'Цемент, дошки, утеплювач на майданчику'],
  ['Кузов авто, причіп', 'Закрили, затягнули, поїхали'],
  ['Садові меблі', 'Накрили на зиму — навесні як нові'],
  ['Техніка', 'Трактор, мотоблок, генератор'],
  ['Човен', 'Без води й листя всередині'],
  ['Дах під час ремонту', 'Зняли покрівлю — дощ не страшний'],
  ['Тимчасовий навіс', 'Над столом, дровами, машиною'],
];

// Per-m² price applies from this area; smaller tarps cost more per m² (server pricing).
const PER_M2_FROM = 15;

const FAQ = [
  ['Це брезент?', 'У побуті такі тенти часто називають брезентом. Наші тенти PLANDEKA — це тканий армований поліетилен з покриттям: легший за класичний брезент, не гниє і не пропускає воду.'],
  ['Тент, брезент, плівка, полотно — яка різниця?', 'Для покупця — ніякої: так по-різному називають одне й те саме сіре тентове полотно для накриття. Хтось шукає «брезент», хтось «плівку» чи «пльонку», хтось «тент». Наш тент PLANDEKA — тканий армований поліетилен з металевими люверсами: міцніший за звичайну плівку і легший за класичний брезент.'],
  ['Чи можна зробити з тенту навіс?', 'Так. Через люверси тент натягують на каркас, стовпи або мотузки — виходить навіс над терасою, машиною, дровами чи робочим місцем. Для навісу радимо щільність 160 г/м²: вона краще тримає вітер.'],
  ['Який розмір брати?', 'Міряйте те, що накриваєте, і додайте з кожного боку запас на звис і кріплення — зазвичай пів метра-метр. Для кузова чи поленниці краще взяти на розмір більший, ніж потім не дотягнути до гачка.'],
  ['Чим відрізняються 120 і 160 г/м²?', '120 г/м² — «Стандарт»: легший, дешевший, для сезонного накриття. 160 г/м² — «Посилений»: щільніший, для вітряних місць, кузова, тривалого використання.'],
  ['Чому малі тенти дорожчі за метр?', `Ціна за м², вказана біля щільності, діє для тентів від ${PER_M2_FROM} м². На малих тентах (2×3, 3×4) стільки ж роботи: шви, кути, люверси, пакування й відправка — тому вони трохи дорожчі за метр. Ціна кожного розміру вказана в каталозі — за весь тент, без доплат.`],
  ['Розмір точний?', 'Виробник вказує допуск ±5%. Тобто тент 4×5 м може бути трохи меншим або більшим у цих межах. Це нормально для тканих тентів.'],
  ['Де люверси?', 'Металеві люверси по всьому периметру приблизно кожен метр. Кути посилені чорним пластиком — там найбільше навантаження.'],
  ['Пропускає воду?', 'Ні. Це тканий армований поліетилен з покриттям — вода просто скочується.'],
  ['Як оплатити?', 'Накладеним платежем на Новій Пошті при отриманні або передоплатою на картку. Після замовлення ми зателефонуємо й усе підтвердимо.'],
];

export default function Home() {
  const qc = useQueryClient();
  const catalog = useGetCatalog();
  const summary = useGetCatalogSummary();
  const { add, items } = useCart();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [density, setDensity] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [flash, setFlash] = useState<number | null>(null);
  const orderBoxRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.location.hash !== '#catalog') return;
    const frame = requestAnimationFrame(() => {
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // On phones/tablets the order box sits below the size grid — bring it into view after a size is picked.
  const selectSize = (sizeId: number) => {
    setSelected(sizeId);
    track('size_select', { sizeId, densityGrams: activeDensity });
    if (window.matchMedia('(max-width: 1023px)').matches) {
      requestAnimationFrame(() => orderBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  };

  const densities = catalog.data?.densities ?? [];
  const sizes = catalog.data?.sizes ?? [];
  const activeDensity = density ?? densities[0]?.grams ?? 120;
  const d = densities.find((x) => x.grams === activeDensity);
  const sel = useMemo(() => sizes.find((s) => s.id === selected) ?? sizes.find((s) => s.popular) ?? sizes[0], [sizes, selected]);
  const priceOf = (sizeId: number) =>
    sizes.find((s) => s.id === sizeId)?.prices.find((p) => p.densityGrams === activeDensity)?.price ?? 0;
  const priceRow = (sizeId: number) =>
    sizes.find((s) => s.id === sizeId)?.prices.find((p) => p.densityGrams === activeDensity);
  const isAvail = (sizeId: number) => priceRow(sizeId)?.available !== false;
  const maxArea = Math.max(1, ...sizes.map((s) => s.area));

  useEffect(() => {
    if (!sizes.length) return;
    return setProductJsonLd(sizes.length, sizes.flatMap((s) => s.prices), window.location.origin);
  }, [sizes]);

  const seen = useRef(new Set<string>());
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const id = e.target.id;
          if (e.isIntersecting && !seen.current.has(id)) {
            seen.current.add(id);
            track('section_view', { label: id });
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.25 },
    );
    ['catalog', 'uses', 'delivery', 'faq'].forEach((id) => {
      const el = document.getElementById(id);
      if (el && !seen.current.has(id)) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  const addToCart = (sizeId: number) => {
    const s = sizes.find((x) => x.id === sizeId);
    if (!s || !isAvail(sizeId)) return;
    add(sizeId, activeDensity);
    track('add_to_cart', { sizeId, densityGrams: activeDensity });
    setFlash(sizeId);
    setTimeout(() => setFlash(null), 900);
    toast({ title: `Тент ${fmtM(s.width)}×${fmtM(s.length)} м додано`, description: `${activeDensity} г/м² · ${uah(priceOf(sizeId))}` });
  };

  const goToCheckout = () => {
    if (!sel || !isAvail(sel.id)) return;
    if (!items.some((item) => item.sizeId === sel.id && item.densityGrams === activeDensity)) {
      add(sel.id, activeDensity);
      track('add_to_cart', { sizeId: sel.id, densityGrams: activeDensity });
    }
    navigate('/checkout');
  };

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden bg-secondary text-secondary-foreground">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-10 md:grid-cols-[1.1fr_1fr] md:pt-16">
          <div className="rise">
            <p className="inline-flex items-center gap-2 rounded-sm border border-accent/40 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <span className="eyelet scale-75" /> Тенти й брезенти з Польщі
            </p>
            <h1 className="font-display mt-5 text-[2.6rem] font-black leading-[0.95] sm:text-6xl md:text-7xl">
              Тент, який <span className="text-primary">не підведе</span> під час дощу.
            </h1>
            <p className="mt-6 max-w-md text-base opacity-80 sm:text-lg">
              Сірі тенти (брезенти) PLANDEKA з металевими люверсами кожен метр і посиленими кутами. Обираєте розмір — бачите ціну — відправляємо Новою Поштою.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#catalog" data-testid="button-hero-catalog" className="group inline-flex items-center gap-2 rounded-sm bg-primary px-6 py-4 font-bold text-primary-foreground transition hover:-translate-y-0.5">
                Підібрати розмір <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </a>
              <a href="#delivery" className="inline-flex items-center rounded-sm border border-secondary-foreground/25 px-6 py-4 font-semibold transition hover:border-accent hover:text-accent">
                Доставка й оплата
              </a>
            </div>
            <a
              href="tel:+380966076787"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-secondary-foreground/80 transition hover:text-accent"
            >
              <PhoneCall className="h-4 w-4 text-accent" />
              Є запитання? Телефонуйте: <span className="font-num font-bold text-accent">096 607 67 87</span>
            </a>
            <dl className="mt-10 grid grid-cols-3 gap-px overflow-hidden rounded-sm bg-secondary-foreground/15">
              {summary.isLoading || !summary.data ? (
                [0, 1, 2].map((i) => <div key={i} className="bg-secondary p-3"><Skeleton className="h-10 bg-secondary-foreground/10" /></div>)
              ) : (
                [
                  ['розмірів', String(summary.data.sizesCount)],
                  ['від', uah(summary.data.minPrice)],
                  ['до, м²', String(summary.data.maxArea)],
                ].map(([l, v]) => (
                  <div key={l} className="bg-secondary p-3" data-testid={`stat-${l}`}>
                    <dt className="text-[11px] uppercase tracking-wider opacity-60">{l}</dt>
                    <dd className="font-num mt-1 text-lg font-bold text-accent sm:text-2xl">{v}</dd>
                  </div>
                ))
              )}
            </dl>
            {summary.isError && (
              <button onClick={() => qc.invalidateQueries({ queryKey: getGetCatalogSummaryQueryKey() })} className="mt-3 text-xs underline opacity-70">
                Не вдалося завантажити — спробувати ще
              </button>
            )}
          </div>
          <div className="relative rise" style={{ animationDelay: '.15s' }}>
            <div className="relative rotate-[1.5deg] rounded-sm bg-card p-2 shadow-2xl">
              <img src={photo('IMG_9193.jpeg')} alt="Сірий тент-брезент PLANDEKA з люверсом і краплями води" width={1242} height={1218} fetchPriority="high" className="aspect-square w-full rounded-sm object-cover" />
              <span className="absolute -left-3 -top-3 eyelet scale-150" />
              <span className="absolute -right-3 -top-3 eyelet scale-150" />
            </div>
            {summary.data && (
              <div className="absolute -bottom-6 -left-2 -rotate-3 rounded-sm bg-accent px-4 py-3 text-accent-foreground shadow-xl sm:-left-6">
                <p className="text-[11px] font-bold uppercase tracking-wider">ціна за м²</p>
                <p className="font-num text-2xl font-bold">від {summary.data.minPricePerM2} грн</p>
                <p className="text-[11px] font-semibold opacity-80">для тентів від {PER_M2_FROM} м²</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* STRIP */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-4 px-4 py-6 text-sm font-semibold md:grid-cols-4">
          {[
            [Droplets, 'Не пропускає воду'],
            [RotateCcw, 'Люверси кожен ~1 м'],
            [Package, 'Посилені чорні кути'],
            [Truck, 'Нова Пошта по Україні'],
          ].map(([I, t], i) => {
            const Icon = I as typeof Droplets;
            return (
              <div key={i} className="flex items-center gap-2.5">
                <Icon className="h-5 w-5 shrink-0 text-primary" /> {t as string}
              </div>
            );
          })}
        </div>
      </section>

      {/* CATALOG */}
      <section id="catalog" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-num text-sm font-bold text-primary">01 / ПРИЛАВОК</p>
            <h2 className="font-display mt-2 text-3xl font-black sm:text-5xl">Розміри і ціни на тенти</h2>
            <p className="mt-2 max-w-lg text-muted-foreground">Оберіть щільність, потім розмір. Ціна — за весь тент, без доплат за люверси.</p>
            <p className="mt-3 max-w-xl rounded-sm border-l-4 border-primary bg-card px-4 py-3 text-sm" data-testid="text-price-rule">
              <b>Ціна за м² — для тентів від {PER_M2_FROM} м².</b> Малі розміри (2×3, 3×4) трохи дорожчі за метр: шви, кути й люверси на них такі самі, як на великих.
            </p>
          </div>
        </div>

        {catalog.isLoading ? (
          <div className="mt-8 grid gap-3">
            <Skeleton className="h-24" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
          </div>
        ) : catalog.isError ? (
          <div className="mt-8 rounded-sm border-2 border-dashed border-destructive/40 p-8 text-center">
            <p className="font-display text-xl font-bold">Каталог не завантажився</p>
            <p className="mt-1 text-muted-foreground">Перевірте з'єднання і спробуйте ще раз.</p>
            <button data-testid="button-retry-catalog" onClick={() => qc.invalidateQueries({ queryKey: getGetCatalogQueryKey() })} className="mt-4 rounded-sm bg-secondary px-5 py-3 font-bold text-secondary-foreground">
              Спробувати ще
            </button>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {densities.map((den) => {
                const on = den.grams === activeDensity;
                return (
                  <button
                    key={den.grams}
                    data-testid={`button-density-${den.grams}`}
                    onClick={() => { setDensity(den.grams); track('density_select', { densityGrams: den.grams }); }}
                    className={`relative rounded-sm border-2 p-5 text-left transition ${on ? 'border-secondary bg-secondary text-secondary-foreground' : 'border-border bg-card hover:border-secondary/50'}`}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-display text-xl font-black">{den.title}</span>
                      <span className={`text-right font-num text-sm font-bold ${on ? 'text-accent' : 'text-primary'}`}>
                        {den.pricePerM2} грн/м²
                        <span className={`block text-[11px] font-semibold ${on ? 'opacity-75' : 'text-muted-foreground'}`}>від {PER_M2_FROM} м²</span>
                      </span>
                    </div>
                    <p className="font-num mt-1 text-3xl font-bold">{den.grams} <span className="text-base">г/м²</span></p>
                    <p className={`mt-2 text-sm ${on ? 'opacity-75' : 'text-muted-foreground'}`}>{den.description}</p>
                    {on && <Check className="absolute right-4 top-4 hidden h-5 w-5 text-accent" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {sizes.map((s, i) => {
                  const on = sel?.id === s.id;
                  const pr = priceRow(s.id);
                  const avail = pr?.available !== false;
                  return (
                    <button
                      key={s.id}
                      data-testid={`card-size-${s.id}`}
                      onClick={() => selectSize(s.id)}
                      style={{ animationDelay: `${i * 30}ms` }}
                      className={`rise group relative overflow-hidden rounded-sm border-2 p-3.5 text-left transition ${avail ? '' : 'opacity-55'} ${on ? 'border-primary bg-primary/[0.07]' : 'border-border bg-card hover:-translate-y-0.5 hover:border-secondary/40'}`}
                    >
                      {s.popular && <span className="absolute right-0 top-0 bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase">Хіт</span>}
                      <p className="font-display text-xl font-black">{fmtM(s.width)}×{fmtM(s.length)}<span className="text-sm font-bold"> м</span></p>
                      <p className="font-num text-xs text-muted-foreground">{fmtM(s.area)} м²</p>
                      <div className="mt-2 h-1 bg-muted"><div className="h-full bg-secondary/60" style={{ width: `${(s.area / maxArea) * 100}%` }} /></div>
                      {avail ? (
                        <p className="font-num mt-2 text-lg font-bold text-primary" data-testid={`text-price-${s.id}`}>{uah(priceOf(s.id))}</p>
                      ) : (
                        <p className="mt-2 text-sm font-bold text-muted-foreground" data-testid={`text-unavailable-${s.id}`}>Немає в наявності</p>
                      )}
                      {avail && pr?.stockLeft != null && (
                        <p className="font-num text-[11px] font-semibold text-destructive/80" data-testid={`text-stock-left-${s.id}`}>Залишилось {pr.stockLeft} шт</p>
                      )}
                    </button>
                  );
                })}
              </div>

              {sel && (
                <aside ref={orderBoxRef} className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
                  <div className="weave rounded-sm border-2 border-secondary bg-card p-5">
                    <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Ваш тент</p>
                    <div className="mt-4 grid place-items-center">
                      <TarpPreview w={sel.width} l={sel.length} />
                    </div>
                    <p className="font-display mt-4 text-3xl font-black">{fmtM(sel.width)}×{fmtM(sel.length)} м</p>
                    <p className="text-sm text-muted-foreground">{fmtM(sel.area)} м² · {d?.title} {activeDensity} г/м² · ±5%</p>
                    <p className="font-num mt-4 text-4xl font-bold text-primary" data-testid="text-selected-price">{uah(priceOf(sel.id))}</p>
                    {sel.area < PER_M2_FROM && (
                      <p className="mt-1 text-xs text-muted-foreground" data-testid="text-small-size-note">
                        Ціна за весь тент. {d?.pricePerM2} грн/м² — для розмірів від {PER_M2_FROM} м².
                      </p>
                    )}
                    {isAvail(sel.id) && priceRow(sel.id)?.stockLeft != null && (
                      <p className="mt-1 text-sm font-semibold text-destructive/80">Залишилось {priceRow(sel.id)?.stockLeft} шт — встигніть замовити</p>
                    )}
                    <button
                      data-testid="button-add-to-cart"
                      disabled={!isAvail(sel.id)}
                      onClick={() => addToCart(sel.id)}
                      className={`mt-4 flex w-full items-center justify-center gap-2 rounded-sm py-4 font-bold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground ${flash === sel.id ? 'bg-accent text-accent-foreground' : 'bg-primary text-primary-foreground hover:brightness-110'}`}
                    >
                      {!isAvail(sel.id) ? 'Немає в наявності' : flash === sel.id ? <><Check className="h-5 w-5" /> У кошику</> : 'Додати в кошик'}
                    </button>
                    <button
                      type="button"
                      onClick={goToCheckout}
                      disabled={!isAvail(sel.id)}
                      className="mt-3 flex min-h-14 w-full touch-manipulation items-center justify-center gap-2 rounded-sm border-2 border-secondary bg-secondary px-3 py-4 text-center text-sm font-bold text-secondary-foreground shadow-sm transition hover:brightness-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
                      data-testid="link-to-checkout"
                    >
                      Перейти до оформлення
                      <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
                    </button>
                    <Link
                      href={densityPath(sel.width, sel.length, activeDensity)}
                      data-testid="link-size-page"
                      className="mt-3 block text-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      Усе про тент {fmtM(sel.width)}×{fmtM(sel.length)} м, {activeDensity} г/м²: вага, люверси, для чого →
                    </Link>
                    <button
                      type="button"
                      data-testid="button-change-size"
                      onClick={() => document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      className="mt-3 block w-full text-center text-sm text-muted-foreground underline-offset-4 hover:underline lg:hidden"
                    >
                      ↑ Обрати інший розмір
                    </button>
                  </div>
                </aside>
              )}
            </div>
          </>
        )}
      </section>

      {/* PHOTOS / DETAILS */}
      <section className="mx-auto mt-24 max-w-6xl px-4">
        <p className="font-num text-sm font-bold text-primary">02 / ЯК ЗРОБЛЕНИЙ</p>
        <h2 className="font-display mt-2 text-3xl font-black sm:text-5xl">Без сюрпризів</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-6">
          <Figure className="md:col-span-3 md:row-span-2" src="IMG_9156.jpeg" title="Люверс і посилений кут" text="Металеві люверси по всьому периметру приблизно кожен метр. Кут закритий чорним пластиком — не рветься при натягу." tall />
          <Figure className="md:col-span-3" src="IMG_9192.jpeg" title="Вода просто скочується" text="Тканий армований поліетилен. Краплі збираються й стікають." />
          <Figure className="md:col-span-3" src="IMG_9171.jpeg" title="Оригінальна етикетка" text="PLANDEKA MOCNA — польський тент, новий, у заводській упаковці." />
        </div>
      </section>

      {/* STOCK */}
      <section className="mt-24 bg-secondary text-secondary-foreground">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2">
          <img src={photo('IMG_9191.jpeg')} alt="Упаковані тенти PLANDEKA на складі" width={1242} height={1411} loading="lazy" decoding="async" className="aspect-[4/5] w-full rounded-sm object-cover md:aspect-square" />
          <div>
            <p className="font-num text-sm font-bold text-accent">03 / СКЛАД</p>
            <h2 className="font-display mt-2 text-3xl font-black sm:text-5xl">Це не картинка з інтернету.</h2>
            <p className="mt-4 text-lg opacity-80">Тенти лежать у нас, запаковані й підписані розміром. Ви замовляєте — ми беремо з полиці потрібний тюк і відправляємо.</p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <img src={photo('IMG_9202.jpeg')} alt="Тент 10×12 м в упаковці" width={1080} height={897} loading="lazy" decoding="async" className="aspect-square w-full rounded-sm object-cover" />
              <img src={photo('IMG_9199.webp')} alt="Тент PLANDEKA SUPER MOCNA" width={1280} height={1280} loading="lazy" decoding="async" className="aspect-square w-full rounded-sm bg-card object-contain" />
            </div>
          </div>
        </div>
      </section>

      {/* USES */}
      <section id="uses" className="mx-auto mt-24 max-w-6xl scroll-mt-20 px-4">
        <div className="grid gap-10 md:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="font-num text-sm font-bold text-primary">04 / ДЛЯ ЧОГО</p>
            <h2 className="font-display mt-2 text-3xl font-black sm:text-5xl">Накрити можна майже все</h2>
            <p className="mt-4 text-muted-foreground">Тент, брезент, накриття, тентове полотно, сіра плівка — як не називай, це одна річ: міцне водонепроникне полотно з люверсами, яке накриває, захищає від дощу і стає навісом. Відправляємо Новою Поштою по всій Україні.</p>
            <img src={photo('IMG_9189.jpeg')} alt="Тент-брезент на дровах, кузові, садових меблях" width={1242} height={1216} loading="lazy" decoding="async" className="mt-6 w-full rounded-sm border border-border" />
          </div>
          <ol className="divide-y divide-border border-y border-border">
            {USES.map(([t, s], i) => (
              <li key={t} className="group flex items-baseline gap-4 py-4 transition hover:bg-card hover:pl-2">
                <span className="font-num w-8 text-sm text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
                <span className="font-display text-lg font-bold">{t}</span>
                <span className="ml-auto hidden text-right text-sm text-muted-foreground sm:block">{s}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['prychepa', 'Тент на причіп', 'Звірити розмір кузова й запас на кріплення'],
            ['drov', 'Тент для дров', 'Підібрати накриття для полінниці'],
            ['sina', 'Тент для сіна й соломи', 'Знайти розмір для штабеля'],
            ['navisu', 'Тент для навісу', 'Полотно для підготовленого каркаса'],
          ].map(([slug, title, text]) => (
            <Link key={slug} href={`/tenty-dlia/${slug}`} className="group rounded-sm border-2 border-border bg-card p-4 transition hover:border-primary">
              <span className="font-display block font-bold group-hover:text-primary">{title}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{text}</span>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary">Як підібрати <ArrowRight className="h-3 w-3" /></span>
            </Link>
          ))}
        </div>
      </section>

      {/* DELIVERY */}
      <section id="delivery" className="mx-auto mt-24 max-w-6xl scroll-mt-20 px-4">
        <p className="font-num text-sm font-bold text-primary">05 / ДОСТАВКА Й ОПЛАТА</p>
        <h2 className="font-display mt-2 text-3xl font-black sm:text-5xl">Три кроки</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-[1.3fr_1fr_1fr]">
          {[
            [Ruler, 'Обираєте розмір', 'Щільність і розмір — і одразу бачите ціну. Додаєте в кошик стільки, скільки треба.'],
            [Truck, 'Ми телефонуємо', 'Підтверджуємо замовлення й відправляємо Новою Поштою у відділення або поштомат.'],
            [Wallet, 'Платите як зручно', 'Накладений платіж при отриманні або передоплата на картку.'],
          ].map(([I, t, s], i) => {
            const Icon = I as typeof Truck;
            return (
              <div key={i} className={`rounded-sm p-6 ${i === 0 ? 'bg-primary text-primary-foreground' : 'border-2 border-border bg-card'}`}>
                <div className="flex items-center justify-between">
                  <Icon className="h-7 w-7" />
                  <span className="font-num text-4xl font-bold opacity-30">{i + 1}</span>
                </div>
                <p className="font-display mt-6 text-xl font-black">{t as string}</p>
                <p className="mt-2 text-sm opacity-80">{s as string}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto mt-24 max-w-3xl scroll-mt-20 px-4">
        <p className="font-num text-sm font-bold text-primary">06 / ПИТАННЯ</p>
        <h2 className="font-display mt-2 text-3xl font-black sm:text-5xl">Чесно і коротко</h2>
        <Accordion type="single" collapsible className="mt-6">
          {FAQ.map(([q, a], i) => (
            <AccordionItem key={i} value={`q${i}`} className="border-border">
              <AccordionTrigger data-testid={`button-faq-${i}`} className="text-left text-base font-bold hover:no-underline">{q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <div className="mt-12 rounded-sm bg-accent p-6 text-accent-foreground sm:p-8">
          <p className="font-display text-2xl font-black">Знаєте розмір? Беріть.</p>
          <a href="#catalog" className="mt-4 inline-flex items-center gap-2 rounded-sm bg-secondary px-5 py-3 font-bold text-secondary-foreground">
            До прилавка <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>
    </div>
  );
}

function Figure({ src, title, text, className = '', tall }: { src: string; title: string; text: string; className?: string; tall?: boolean }) {
  return (
    <figure className={`group overflow-hidden rounded-sm border border-border bg-card ${className}`}>
      <div className="overflow-hidden">
        <img src={photo(src)} alt={`Тент PLANDEKA — ${title.toLowerCase()}`} loading="lazy" decoding="async" className={`w-full object-cover transition duration-700 group-hover:scale-105 ${tall ? 'aspect-square md:aspect-[4/4.6]' : 'aspect-[16/9]'}`} />
      </div>
      <figcaption className="p-4">
        <p className="font-display font-bold">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      </figcaption>
    </figure>
  );
}
