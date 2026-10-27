import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearch } from 'wouter';
import { ArrowRight, Check, ChevronRight, Droplets, PhoneCall, RotateCcw, Package, Truck, Wallet } from 'lucide-react';
import { useGetCatalog, getGetCatalogQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { TarpPreview } from '@/components/tarp-preview';
import { useCart, uah, photo, fmtM } from '@/lib/cart';
import { track } from '@/lib/analytics';
import { PROD_URL, markNoIndex, setJsonLd, setPageMeta } from '@/lib/seo';
import { dims, sizePath, sizeSeo, sizeSlug, usesFor, weightKg } from '@/lib/sizes';

const PER_M2_FROM = 15;

export default function TentSizePage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const search = useSearch();
  const qc = useQueryClient();
  const catalog = useGetCatalog();
  const { add, items } = useCart();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [density, setDensity] = useState<number | null>(() => Number(new URLSearchParams(search).get('d')) || null);
  const [added, setAdded] = useState(false);

  const densities = catalog.data?.densities ?? [];
  const sizes = catalog.data?.sizes ?? [];
  const size = sizes.find((s) => sizeSlug(s.width, s.length) === slug);
  const activeDensity = densities.some((d) => d.grams === density) ? density! : densities[0]?.grams ?? 120;
  const row = size?.prices.find((p) => p.densityGrams === activeDensity);
  const available = row?.available !== false;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [slug]);

  useEffect(() => {
    if (!catalog.data) return;
    if (!size) {
      markNoIndex('Розмір не знайдено | Тенти PLANDEKA');
      return;
    }
    const d = dims(size.width, size.length);
    const path = sizePath(size.width, size.length);
    setPageMeta({
      ...sizeSeo(size),
      path,
    });
    const origin = window.location.origin;
    return setJsonLd('ld-size', [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: `Тент PLANDEKA ${d} з люверсами`,
        description: `Сірий тент (брезент) PLANDEKA ${d}, площа ${fmtM(size.area)} м², металеві люверси по периметру, посилені кути. Щільність ${size.prices.map((p) => p.densityGrams).join(' або ')} г/м².`,
        sku: `PLD-${slug}`,
        brand: { '@type': 'Brand', name: 'PLANDEKA' },
        image: [`${origin}/photos/IMG_9193.jpeg`, `${origin}/photos/IMG_9156.jpeg`, `${origin}/photos/IMG_9192.jpeg`],
        offers: size.prices.map((p) => ({
          '@type': 'Offer',
          sku: `PLD-${slug}-${p.densityGrams}`,
          name: `${d}, ${p.densityGrams} г/м²`,
          url: `${PROD_URL}${path}?d=${p.densityGrams}`,
          price: p.price,
          priceCurrency: 'UAH',
          itemCondition: 'https://schema.org/NewCondition',
          availability: p.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          seller: { '@id': `${PROD_URL}/#store` },
        })),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Тенти PLANDEKA', item: `${PROD_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Розміри і ціни', item: `${PROD_URL}/#catalog` },
          { '@type': 'ListItem', position: 3, name: `Тент ${d}`, item: `${PROD_URL}${path}` },
        ],
      },
    ]);
  }, [catalog.data, size, slug]);

  if (catalog.isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10">
        <Skeleton className="h-8 w-60" />
        <Skeleton className="h-16 w-3/4" />
        <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-80" /><Skeleton className="h-80" /></div>
      </div>
    );
  }
  if (catalog.isError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="font-display text-2xl font-black">Не вдалося завантажити тент</p>
        <button data-testid="button-retry-size" onClick={() => qc.invalidateQueries({ queryKey: getGetCatalogQueryKey() })} className="mt-4 rounded-sm bg-secondary px-5 py-3 font-bold text-secondary-foreground">Спробувати ще</button>
      </div>
    );
  }
  if (!size) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="font-num text-7xl font-bold text-primary">?</p>
        <h1 className="font-display mt-4 text-3xl font-black">Такого розміру зараз немає</h1>
        <p className="mt-2 text-muted-foreground">Подивіться всі доступні розміри та ціни.</p>
        <Link href="/#catalog" data-testid="link-size-missing-catalog" className="mt-6 inline-flex rounded-sm bg-secondary px-6 py-4 font-bold text-secondary-foreground">До розмірів</Link>
      </div>
    );
  }

  const d = dims(size.width, size.length);
  const perimeter = 2 * (size.width + size.length);
  const den = densities.find((x) => x.grams === activeDensity);
  const price = row?.price ?? 0;
  const idx = sizes.findIndex((s) => s.id === size.id);

  const addToCart = () => {
    if (!available) return;
    add(size.id, activeDensity);
    track('add_to_cart', { sizeId: size.id, densityGrams: activeDensity });
    setAdded(true);
    setTimeout(() => setAdded(false), 900);
    toast({ title: `Тент ${d} додано`, description: `${activeDensity} г/м² · ${uah(price)}` });
  };
  const checkout = () => {
    if (!available) return;
    if (!items.some((i) => i.sizeId === size.id && i.densityGrams === activeDensity)) {
      add(size.id, activeDensity);
      track('add_to_cart', { sizeId: size.id, densityGrams: activeDensity });
    }
    navigate('/checkout');
  };

  const specs: [string, string][] = [
    ['Розмір', `${d} (±5%)`],
    ['Площа', `${fmtM(size.area)} м²`],
    ['Периметр', `${fmtM(perimeter)} м`],
    ['Люверси', `≈ ${Math.round(perimeter)} шт, приблизно кожен метр`],
    ...densities.map((x): [string, string] => [`Вага, ${x.grams} г/м²`, `≈ ${fmtM(weightKg(size.area, x.grams))} кг`]),
    ['Кути', 'посилені чорним пластиком'],
    ['Матеріал', 'тканий армований поліетилен з покриттям'],
    ['Колір', 'сірий'],
  ];

  const faq: [string, string][] = [
    [`Скільки коштує тент ${d}?`, `${size.prices.map((p) => `${densities.find((x) => x.grams === p.densityGrams)?.title ?? ''} ${p.densityGrams} г/м² — ${uah(p.price)}`).join('; ')}. Ціна за весь тент, люверси вже включені.`],
    [`Скільки важить тент ${d}?`, `Орієнтовно ${densities.map((x) => `${fmtM(weightKg(size.area, x.grams))} кг (${x.grams} г/м²)`).join(' або ')} — розраховано за щільністю тканини, без упаковки.`],
    [`Скільки люверсів на тенті ${d}?`, `Люверси йдуть по всьому периметру приблизно кожен метр — це близько ${Math.round(perimeter)} шт на периметр ${fmtM(perimeter)} м.`],
    ['Як швидко доставите?', 'Відправляємо Новою Поштою у відділення або поштомат по всій Україні. Після замовлення телефонуємо й підтверджуємо деталі.'],
    ['Як оплатити?', 'Накладеним платежем при отриманні або передоплатою на картку.'],
  ];

  return (
    <div>
      {/* HERO */}
      <section className="bg-secondary text-secondary-foreground">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-6">
          <nav aria-label="Навігація" className="flex flex-wrap items-center gap-1 text-xs font-semibold opacity-70">
            <Link href="/" className="hover:text-accent">Тенти PLANDEKA</Link>
            <ChevronRight className="h-3 w-3" />
            <Link href="/#catalog" className="hover:text-accent">Розміри і ціни</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-accent">{d}</span>
          </nav>

          <div className="mt-6 grid gap-10 md:grid-cols-[1.1fr_1fr]">
            <div className="rise">
              <p className="inline-flex items-center gap-2 rounded-sm border border-accent/40 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.2em] text-accent">
                <span className="eyelet scale-75" /> Тент-брезент · {fmtM(size.area)} м²
              </p>
              <h1 className="font-display mt-4 text-[2.4rem] font-black leading-[0.95] sm:text-6xl" data-testid="text-size-title">
                Тент {fmtM(size.width)}×{fmtM(size.length)} м <span className="text-primary">з люверсами</span>
              </h1>
              <p className="mt-5 max-w-md opacity-80">
                Сірий тент (брезент) PLANDEKA з Польщі: металеві люверси по периметру, посилені кути, не пропускає воду. Підходить для: {usesFor(size.area).slice(0, 3).join(', ').toLowerCase()}.
              </p>

              <div className="mt-7 grid grid-cols-2 gap-2.5">
                {densities.map((x) => {
                  const on = x.grams === activeDensity;
                  const p = size.prices.find((pp) => pp.densityGrams === x.grams);
                  return (
                    <button
                      key={x.grams}
                      data-testid={`button-size-density-${x.grams}`}
                      onClick={() => { setDensity(x.grams); track('density_select', { densityGrams: x.grams }); }}
                      className={`rounded-sm border-2 p-3.5 text-left transition ${on ? 'border-accent bg-accent text-accent-foreground' : 'border-secondary-foreground/20 hover:border-accent/60'}`}
                    >
                      <span className="block text-sm font-bold">{x.title}</span>
                      <span className="font-num block text-xs opacity-75">{x.grams} г/м²</span>
                      <span className="font-num mt-1 block text-xl font-bold">{p?.available === false ? 'немає' : uah(p?.price ?? 0)}</span>
                    </button>
                  );
                })}
              </div>

              <p className="font-num mt-6 text-5xl font-bold text-accent" data-testid="text-size-price">{uah(price)}</p>
              <p className="mt-1 text-sm opacity-70">
                за весь тент · {den?.title} {activeDensity} г/м²{size.area < PER_M2_FROM ? ` · ${den?.pricePerM2} грн/м² діє від ${PER_M2_FROM} м²` : ` · ${den?.pricePerM2} грн/м²`}
              </p>
              {available && row?.stockLeft != null && (
                <p className="mt-1 text-sm font-semibold text-accent">Залишилось {row.stockLeft} шт</p>
              )}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  data-testid="button-size-add"
                  disabled={!available}
                  onClick={addToCart}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-sm px-6 py-4 font-bold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground ${added ? 'bg-accent text-accent-foreground' : 'bg-primary text-primary-foreground hover:brightness-110'}`}
                >
                  {!available ? 'Немає в наявності' : added ? <><Check className="h-5 w-5" /> У кошику</> : 'Додати в кошик'}
                </button>
                <button
                  data-testid="button-size-checkout"
                  disabled={!available}
                  onClick={checkout}
                  className="flex flex-1 items-center justify-center gap-2 rounded-sm border-2 border-secondary-foreground/30 px-6 py-4 font-bold transition hover:border-accent hover:text-accent disabled:opacity-50"
                >
                  Оформити <ArrowRight className="h-5 w-5" />
                </button>
              </div>
              <a href="tel:+380966076787" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold opacity-80 transition hover:text-accent">
                <PhoneCall className="h-4 w-4 text-accent" /> Запитання? <span className="font-num font-bold text-accent">096 607 67 87</span>
              </a>
            </div>

            <div className="rise relative self-start" style={{ animationDelay: '.12s' }}>
              <div className="weave relative grid min-h-[320px] place-items-center rounded-sm bg-card p-8 text-foreground">
                <span className="font-num absolute left-1/2 top-3 -translate-x-1/2 text-xs font-bold text-muted-foreground">{fmtM(size.width)} м</span>
                <span className="font-num absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-xs font-bold text-muted-foreground">{fmtM(size.length)} м</span>
                <TarpPreview w={size.width} l={size.length} />
                <p className="font-num mt-4 text-sm font-bold text-muted-foreground">{fmtM(size.area)} м² · ≈ {Math.round(perimeter)} люверсів</p>
              </div>
              <img
                src={photo('IMG_9156.jpeg')}
                alt={`Люверс і посилений кут тента ${d}`}
                width={1242}
                height={1242}
                className="absolute -bottom-6 -left-3 hidden h-32 w-32 -rotate-3 rounded-sm border-4 border-secondary object-cover shadow-xl sm:block"
              />
            </div>
          </div>
        </div>
      </section>

      {/* STRIP */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-4 px-4 py-5 text-sm font-semibold md:grid-cols-4">
          {([[Droplets, 'Не пропускає воду'], [RotateCcw, 'Люверси кожен ~1 м'], [Package, 'Посилені кути'], [Truck, 'Нова Пошта']] as const).map(([Icon, t]) => (
            <div key={t} className="flex items-center gap-2.5"><Icon className="h-5 w-5 shrink-0 text-primary" /> {t}</div>
          ))}
        </div>
      </section>

      {/* SPECS + USES */}
      <section className="mx-auto mt-16 grid max-w-6xl gap-10 px-4 md:grid-cols-2">
        <div>
          <p className="font-num text-sm font-bold text-primary">ХАРАКТЕРИСТИКИ</p>
          <h2 className="font-display mt-2 text-3xl font-black">Тент {d} у цифрах</h2>
          <dl className="mt-6 divide-y divide-border border-y border-border" data-testid="list-size-specs">
            {specs.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 py-3">
                <dt className="text-sm text-muted-foreground">{k}</dt>
                <dd className="font-num text-right text-sm font-bold">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">Вага й кількість люверсів — орієнтовні, розраховані за розміром і щільністю.</p>
        </div>
        <div>
          <p className="font-num text-sm font-bold text-primary">ДЛЯ ЧОГО</p>
          <h2 className="font-display mt-2 text-3xl font-black">Що накрити тентом {d}</h2>
          <ul className="mt-6 space-y-2.5">
            {usesFor(size.area).map((u) => (
              <li key={u} className="flex items-center gap-3 rounded-sm border-2 border-border bg-card px-4 py-3 font-semibold">
                <Check className="h-5 w-5 shrink-0 text-primary" /> {u}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">Порада: беріть із запасом 0,5–1 м з кожного боку на звис і кріплення.</p>
        </div>
      </section>

      {/* PHOTOS */}
      <section className="mx-auto mt-16 max-w-6xl px-4">
        <div className="grid grid-cols-3 gap-3">
          {[
            ['IMG_9193.jpeg', 'Сірий тент PLANDEKA з люверсом'],
            ['IMG_9192.jpeg', 'Вода скочується з тента'],
            ['IMG_9171.jpeg', 'Етикетка PLANDEKA MOCNA'],
          ].map(([src, alt]) => (
            <img key={src} src={photo(src)} alt={`${alt} — тент ${d}`} loading="lazy" decoding="async" className="aspect-square w-full rounded-sm border border-border object-cover" />
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto mt-16 max-w-3xl px-4">
        <p className="font-num text-sm font-bold text-primary">ПИТАННЯ</p>
        <h2 className="font-display mt-2 text-3xl font-black">Про тент {d}</h2>
        <div className="mt-6 divide-y divide-border border-y border-border">
          {faq.map(([q, a]) => (
            <div key={q} className="py-4">
              <h3 className="font-bold">{q}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{a}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-sm bg-card p-4"><Truck className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><p className="text-sm"><b>Нова Пошта</b> — відділення або поштомат по всій Україні.</p></div>
          <div className="flex items-start gap-3 rounded-sm bg-card p-4"><Wallet className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><p className="text-sm"><b>Оплата</b> — при отриманні або на картку.</p></div>
        </div>
      </section>

      {/* OTHER SIZES */}
      <section className="mx-auto mt-16 max-w-6xl px-4">
        <p className="font-num text-sm font-bold text-primary">ІНШІ РОЗМІРИ</p>
        <h2 className="font-display mt-2 text-3xl font-black">Потрібен більший чи менший?</h2>
        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {sizes.map((s, i) => {
            const on = s.id === size.id;
            const near = Math.abs(i - idx) === 1;
            const p = s.prices.find((pp) => pp.densityGrams === activeDensity);
            return (
              <Link
                key={s.id}
                href={sizePath(s.width, s.length)}
                data-testid={`link-other-size-${s.id}`}
                aria-current={on ? 'page' : undefined}
                className={`rounded-sm border-2 p-3 transition ${on ? 'border-primary bg-primary/[0.07]' : near ? 'border-secondary/50 bg-card hover:-translate-y-0.5' : 'border-border bg-card hover:-translate-y-0.5 hover:border-secondary/40'}`}
              >
                <span className="font-display block text-lg font-black">{fmtM(s.width)}×{fmtM(s.length)}</span>
                <span className="font-num block text-sm font-bold text-primary">{p?.available === false ? 'немає' : uah(p?.price ?? 0)}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
