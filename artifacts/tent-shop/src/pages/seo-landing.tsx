import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { ArrowRight, Check, ChevronRight, Droplets, Package, PhoneCall, RotateCcw, Truck } from 'lucide-react';
import { useGetCatalog, useGetSeoPage, getGetSeoPageQueryKey } from '@workspace/api-client-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { TarpPreview } from '@/components/tarp-preview';
import { useCart, uah, fmtM } from '@/lib/cart';
import { track } from '@/lib/analytics';
import { PROD_URL, markNoIndex, setJsonLd, setPageMeta } from '@/lib/seo';
import { dims, sizePath } from '@/lib/sizes';

/** Text used when the owner left the page description empty. */
export const defaultIntro = (title: string) =>
  `${title} від PLANDEKA: сірі тенти (брезент, тентове полотно) з металевими люверсами приблизно кожен метр, посиленими кутами, вода по них просто скочується. Нижче — розміри, які найчастіше беруть саме для цього. Ціна за весь тент, доставка Новою Поштою по всій Україні, оплата при отриманні.`;

export default function SeoLandingPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const page = useGetSeoPage(slug, { query: { queryKey: getGetSeoPageQueryKey(slug), retry: false } });
  const catalog = useGetCatalog();
  const { add } = useCart();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [density, setDensity] = useState<number | null>(null);
  const [flash, setFlash] = useState<number | null>(null);

  const densities = catalog.data?.densities ?? [];
  const activeDensity = density ?? densities[0]?.grams ?? 120;
  const p = page.data;
  const sizes = p ? p.sizeIds.map((id) => catalog.data?.sizes.find((s) => s.id === id)).filter((s): s is NonNullable<typeof s> => !!s) : [];
  const intro = p ? (p.intro || defaultIntro(p.title)) : '';

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [slug]);

  useEffect(() => {
    if (page.isError) { markNoIndex('Сторінку не знайдено | Тенти PLANDEKA'); return; }
    if (!p || !sizes.length) return;
    const all = sizes.flatMap((s) => s.prices.filter((x) => x.available).map((x) => x.price));
    const min = all.length ? Math.min(...all) : null;
    const path = `/tenty/${p.slug}`;
    const flat = intro.replace(/\s+/g, ' ');
    setPageMeta({
      title: `${p.title} — купити${min ? `, ціна від ${min} грн` : ''} | PLANDEKA`,
      description: flat.length > 158 ? `${flat.slice(0, 155).replace(/\s\S*$/, '')}…` : flat,
      path,
    });
    return setJsonLd('ld-landing', [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Тенти PLANDEKA', item: `${PROD_URL}/` },
          { '@type': 'ListItem', position: 2, name: p.title, item: `${PROD_URL}${path}` },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: p.title,
        itemListElement: sizes.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: `Тент ${dims(s.width, s.length)}`, url: `${PROD_URL}${sizePath(s.width, s.length)}` })),
      },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, catalog.data, page.isError]);

  if (page.isLoading || catalog.isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10">
        <Skeleton className="h-6 w-48" /><Skeleton className="h-16 w-2/3" /><Skeleton className="h-24 w-full" />
        <div className="grid gap-3 sm:grid-cols-3"><Skeleton className="h-64" /><Skeleton className="h-64" /><Skeleton className="h-64" /></div>
      </div>
    );
  }
  if (page.isError || !p) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="font-num text-7xl font-bold text-primary">404</p>
        <h1 className="font-display mt-4 text-3xl font-black">Такої сторінки немає</h1>
        <Link href="/#catalog" data-testid="link-landing-missing" className="mt-6 inline-flex rounded-sm bg-secondary px-6 py-4 font-bold text-secondary-foreground">Усі розміри й ціни</Link>
      </div>
    );
  }

  const addToCart = (sizeId: number, label: string, price: number) => {
    add(sizeId, activeDensity);
    track('add_to_cart', { sizeId, densityGrams: activeDensity });
    setFlash(sizeId);
    setTimeout(() => setFlash(null), 900);
    toast({ title: `Тент ${label} додано`, description: `${activeDensity} г/м² · ${uah(price)}` });
  };

  return (
    <div>
      <section className="bg-secondary text-secondary-foreground">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-6">
          <nav aria-label="Навігація" className="flex flex-wrap items-center gap-1 text-xs font-semibold opacity-70">
            <Link href="/" className="hover:text-accent">Тенти PLANDEKA</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-accent">{p.title}</span>
          </nav>
          <div className="rise mt-6 max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-sm border border-accent/40 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <span className="eyelet scale-75" /> Тенти PLANDEKA
            </p>
            <h1 className="font-display mt-4 text-[2.4rem] font-black leading-[0.95] sm:text-6xl" data-testid="text-landing-title">{p.title}</h1>
            <div className="mt-5 space-y-3 opacity-80">
              {intro.split(/\n\s*\n/).map((para, i) => <p key={i}>{para}</p>)}
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-4 px-4 py-5 text-sm font-semibold md:grid-cols-4">
          {([[Droplets, 'Не пропускає воду'], [RotateCcw, 'Люверси кожен ~1 м'], [Package, 'Посилені кути'], [Truck, 'Нова Пошта']] as const).map(([Icon, t]) => (
            <div key={t} className="flex items-center gap-2.5"><Icon className="h-5 w-5 shrink-0 text-primary" /> {t}</div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-6xl px-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-num text-sm font-bold text-primary">ПІДІБРАНІ РОЗМІРИ</p>
            <h2 className="font-display mt-2 text-3xl font-black">Що беруть для цього</h2>
          </div>
          <div className="flex gap-1 rounded-sm bg-muted p-1">
            {densities.map((x) => (
              <button key={x.grams} data-testid={`button-landing-density-${x.grams}`} onClick={() => setDensity(x.grams)}
                className={`rounded-sm px-3 py-2 text-sm font-bold transition ${x.grams === activeDensity ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground'}`}>
                {x.title} {x.grams} г/м²
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sizes.map((s) => {
            const row = s.prices.find((x) => x.densityGrams === activeDensity);
            const avail = row?.available !== false;
            const label = dims(s.width, s.length);
            return (
              <article key={s.id} className="weave flex flex-col rounded-sm border-2 border-border bg-card p-5" data-testid={`card-landing-size-${s.id}`}>
                <div className="grid h-44 place-items-center overflow-hidden [&_svg]:h-auto [&_svg]:max-h-40 [&_svg]:w-auto"><TarpPreview w={s.width} l={s.length} /></div>
                <Link href={sizePath(s.width, s.length)} className="font-display mt-3 text-2xl font-black hover:text-primary">Тент {fmtM(s.width)}×{fmtM(s.length)} м</Link>
                <p className="font-num text-xs text-muted-foreground">{fmtM(s.area)} м² · ≈ {Math.round(2 * (s.width + s.length))} люверсів</p>
                <p className="font-num mt-3 text-3xl font-bold text-primary">{avail ? uah(row?.price ?? 0) : <span className="text-base text-muted-foreground">Немає в наявності</span>}</p>
                <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                  <button disabled={!avail} data-testid={`button-landing-add-${s.id}`} onClick={() => addToCart(s.id, label, row?.price ?? 0)}
                    className={`flex items-center justify-center gap-1.5 rounded-sm py-3 text-sm font-bold transition active:scale-[0.97] disabled:bg-muted disabled:text-muted-foreground ${flash === s.id ? 'bg-accent text-accent-foreground' : 'bg-primary text-primary-foreground hover:brightness-110'}`}>
                    {flash === s.id ? <><Check className="h-4 w-4" /> Додано</> : 'У кошик'}
                  </button>
                  <Link href={sizePath(s.width, s.length)} data-testid={`link-landing-size-${s.id}`}
                    className="flex items-center justify-center gap-1 rounded-sm border-2 border-secondary py-3 text-sm font-bold transition hover:bg-secondary hover:text-secondary-foreground">
                    Детальніше <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-10 flex flex-col items-start gap-4 rounded-sm bg-secondary p-6 text-secondary-foreground sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-2xl font-black">Не знаєте, який розмір?</p>
            <p className="mt-1 text-sm opacity-75">Скажіть, що треба накрити — підкажемо по телефону.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="tel:+380966076787" className="inline-flex items-center gap-2 rounded-sm bg-accent px-5 py-3 font-bold text-accent-foreground"><PhoneCall className="h-4 w-4" /> 096 607 67 87</a>
            <button onClick={() => navigate('/#catalog')} data-testid="button-landing-all-sizes" className="rounded-sm border-2 border-secondary-foreground/30 px-5 py-3 font-bold hover:border-accent hover:text-accent">Усі розміри</button>
          </div>
        </div>
      </section>
    </div>
  );
}
