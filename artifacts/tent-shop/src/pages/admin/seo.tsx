import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3, Check, Copy, ExternalLink, FileSearch, Gauge, Loader2, MapPin, Megaphone, Radar, Search, ShoppingBag, Sparkles, TriangleAlert, X, Zap, ListTree,
} from 'lucide-react';
import { useGetCatalog } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { PageHead, Panel, Skel, ErrorBox } from '@/components/admin/ui';
import { PROD_URL } from '@/lib/seo';
import { sizePath, sizeSeo } from '@/lib/sizes';
import { fmtM, uah } from '@/lib/cart';

const BASE = import.meta.env.BASE_URL;
const PROPERTY = `${PROD_URL}/`;
const enc = encodeURIComponent;
const SITEMAP_URL = `${PROD_URL}/sitemap.xml`;
const FEED_URL = `${PROD_URL}/api/merchant-feed.xml`;

const gsc = (page: string) => `https://search.google.com/search-console/${page}?resource_id=${enc(PROPERTY)}`;
const inspectUrl = (url: string) => `https://search.google.com/search-console/inspect?resource_id=${enc(PROPERTY)}&id=${enc(url)}`;
const richUrl = (url: string) => `https://search.google.com/test/rich-results?url=${enc(url)}`;
const speedUrl = (url: string) => `https://pagespeed.web.dev/report?url=${enc(url)}&form_factor=mobile`;
const googleQ = (q: string) => `https://www.google.com/search?q=${enc(q)}&hl=uk&gl=ua`;

const KEYWORDS = ['тент купити', 'брезент купити', 'тент з люверсами', 'тент на причіп', 'тент для сіна', 'тент для дров', 'тент PLANDEKA', 'брезент 120 г/м2'];

type Status = 'ok' | 'warn' | 'fail';
type CheckResult = { id: string; label: string; status: Status; detail: string };

async function fetchText(path: string) {
  const r = await fetch(`${BASE}${path.replace(/^\//, '')}`, { cache: 'no-store' });
  return { ok: r.ok, text: r.ok ? await r.text() : '', type: r.headers.get('content-type') ?? '' };
}

async function runChecks(sizesCount: number): Promise<CheckResult[]> {
  const out: CheckResult[] = [];
  const push = (id: string, label: string, status: Status, detail: string): void => { out.push({ id, label, status, detail }); };
  const safe = async (id: string, label: string, fn: () => Promise<unknown>) => {
    try { await fn(); } catch { push(id, label, 'fail', 'Не вдалося перевірити — немає відповіді'); }
  };

  await Promise.all([
    safe('robots', 'Дозвіл для Google (robots.txt)', async () => {
      const r = await fetchText('robots.txt');
      if (!r.ok) return push('robots', 'Дозвіл для Google (robots.txt)', 'fail', 'Файл не відкривається');
      const blocksAll = /Disallow:\s*\/\s*$/m.test(r.text);
      push('robots', 'Дозвіл для Google (robots.txt)', blocksAll ? 'fail' : r.text.includes('Sitemap:') ? 'ok' : 'warn',
        blocksAll ? 'Сайт закритий від пошуку!' : r.text.includes('Sitemap:') ? 'Сайт відкритий, карта сайту вказана' : 'Відкритий, але без посилання на карту сайту');
    }),
    safe('sitemap', 'Карта сайту для Google', async () => {
      const r = await fetchText('api/sitemap.xml');
      if (!r.ok) return push('sitemap', 'Карта сайту для Google', 'fail', 'Карта не відкривається');
      const pages = (r.text.match(/<loc>[^<]*\/tent\//g) ?? []).length;
      push('sitemap', 'Карта сайту для Google', pages >= sizesCount ? 'ok' : 'warn',
        `${pages + 1} сторінок: головна + ${pages} сторінок розмірів`);
    }),
    safe('feed', 'Товари для Google Покупок', async () => {
      const r = await fetchText('api/merchant-feed.xml');
      if (!r.ok) return push('feed', 'Товари для Google Покупок', 'fail', 'Фід не відкривається');
      const items = (r.text.match(/<item>/g) ?? []).length;
      const inStock = (r.text.match(/in_stock</g) ?? []).length;
      push('feed', 'Товари для Google Покупок', items ? 'ok' : 'fail', `${items} товарів у фіді, ${inStock} в наявності, ціни з кабінету`);
    }),
    safe('html', 'Заголовок, опис і розмітка', async () => {
      const r = await fetchText('');
      const html = r.text;
      const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
      const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
      const ld = (html.match(/application\/ld\+json/g) ?? []).length;
      const verified = html.includes('google-site-verification');
      push('title', 'Заголовок у Google', title.length >= 30 && title.length <= 70 ? 'ok' : 'warn', `${title.length} символів — «${title}»`);
      push('desc', 'Опис під заголовком', desc.length >= 70 && desc.length <= 170 ? 'ok' : 'warn', `${desc.length} символів`);
      push('ld', 'Розширені результати (зірочки, ціни, FAQ)', ld >= 2 ? 'ok' : 'warn', `${ld} блоки розмітки: магазин, сайт, питання; ціни додаються на сторінках`);
      push('verify', 'Підтвердження в Search Console', verified ? 'ok' : 'fail', verified ? 'Код Google на місці' : 'Код підтвердження зник');
    }),
    safe('icons', 'Іконка сайту і картинка для соцмереж', async () => {
      const og = document.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content ?? '';
      const ogPath = og ? new URL(og, window.location.href).pathname : '';
      const [fav, img] = await Promise.all([
        fetch(`${BASE}favicon-192.png`, { method: 'HEAD' }),
        ogPath ? fetch(ogPath, { method: 'HEAD' }) : Promise.resolve(null),
      ]);
      push('icons', 'Іконка сайту і картинка для соцмереж', fav.ok && img?.ok ? 'ok' : 'warn',
        `${fav.ok ? 'іконка є' : 'іконки немає'}, ${img?.ok ? 'картинка для превʼю є' : 'картинки для превʼю немає'}`);
    }),
    safe('speed', 'Швидкість відповіді', async () => {
      const t = performance.now();
      await fetch(`${BASE}api/catalog`, { cache: 'no-store' });
      const ms = Math.round(performance.now() - t);
      push('speed', 'Швидкість відповіді', ms < 800 ? 'ok' : ms < 2000 ? 'warn' : 'fail', `Каталог відповів за ${ms} мс`);
    }),
  ]);
  const order = ['robots', 'sitemap', 'feed', 'title', 'desc', 'ld', 'verify', 'icons', 'speed'];
  return out.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}

function ScoreRing({ score }: { score: number }) {
  const r = 52, c = 2 * Math.PI * r;
  const color = score >= 90 ? 'hsl(152 42% 40%)' : score >= 60 ? 'hsl(46 98% 54%)' : 'hsl(0 72% 55%)';
  return (
    <div className="relative grid h-36 w-36 shrink-0 place-items-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeOpacity={0.15} strokeWidth={10} />
        <motion.circle
          cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth={10} strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - score / 100) }}
          transition={{ duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </svg>
      <div className="text-center">
        <p className="font-num text-4xl font-bold" data-testid="text-seo-score">{score}</p>
        <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">зі 100</p>
      </div>
    </div>
  );
}

function ToolLink({ href, icon: Icon, title, text, testId }: { href: string; icon: typeof Search; title: string; text: string; testId: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-testid={testId}
      className="group flex items-start gap-3 rounded-sm border-2 border-border bg-card p-3.5 transition hover:-translate-y-0.5 hover:border-primary"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-sm bg-secondary text-accent transition group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1 text-sm font-bold">{title}<ExternalLink className="h-3 w-3 opacity-40" /></span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{text}</span>
      </span>
    </a>
  );
}

function IconBtn({ href, onClick, label, children, testId }: { href?: string; onClick?: () => void; label: string; children: React.ReactNode; testId: string }) {
  const cls = 'inline-flex items-center gap-1.5 rounded-sm border border-border px-2.5 py-1.5 text-xs font-bold transition hover:border-primary hover:text-primary';
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" title={label} className={cls} data-testid={testId}>{children}</a>
  ) : (
    <button type="button" onClick={onClick} title={label} className={cls} data-testid={testId}>{children}</button>
  );
}

export default function AdminSeo() {
  const catalog = useGetCatalog();
  const { toast } = useToast();
  const [checking, setChecking] = useState(false);
  const [results, setResults] = useState<CheckResult[] | null>(null);
  const sizes = catalog.data?.sizes ?? [];

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: `${what} скопійовано`, description: text });
    } catch {
      toast({ title: 'Не вдалося скопіювати', description: text, variant: 'destructive' });
    }
  };

  const check = async () => {
    setChecking(true);
    setResults(null);
    try {
      const [res] = await Promise.all([runChecks(sizes.length), new Promise((r) => setTimeout(r, 700))]);
      setResults(res);
    } finally {
      setChecking(false);
    }
  };

  const score = results ? Math.round((results.reduce((a, r) => a + (r.status === 'ok' ? 1 : r.status === 'warn' ? 0.5 : 0), 0) / results.length) * 100) : null;

  return (
    <div className="space-y-4">
      <PageHead kicker="Пошук Google" title="SEO+">
        <button
          onClick={check}
          disabled={checking || catalog.isLoading}
          data-testid="button-seo-check"
          className="inline-flex items-center gap-2 rounded-sm bg-primary px-5 py-3 font-bold text-primary-foreground transition hover:brightness-110 active:scale-[0.97] disabled:opacity-60"
        >
          {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
          {checking ? 'Перевіряю…' : 'Перевірити сайт'}
        </button>
      </PageHead>

      {/* HEALTH */}
      <Panel dark i={0}>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          {score !== null ? <ScoreRing score={score} /> : (
            <div className="grid h-36 w-36 shrink-0 place-items-center rounded-full border-[10px] border-secondary-foreground/15">
              {checking ? <Loader2 className="h-8 w-8 animate-spin text-accent" /> : <Sparkles className="h-8 w-8 text-accent" />}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-display text-2xl font-black">
              {score === null ? 'Наскільки Google любить ваш сайт?' : score >= 90 ? 'Сайт у чудовій формі для Google' : score >= 60 ? 'Добре, але є що підтягнути' : 'Є проблеми, які заважають Google'}
            </p>
            <p className="mt-1 text-sm opacity-70">
              {score === null
                ? `Натисніть «Перевірити сайт» — за секунду перевірю карту сайту, фід товарів, заголовки, розмітку і швидкість. Для кожного з ${sizes.length || 14} розмірів уже створена окрема сторінка, яку Google може знайти за запитом на кшталт «тент 6х10».`
                : 'Сторінки розмірів, карта сайту і фід оновлюються самі, коли ви змінюєте ціни чи наявність у «Склад і ціни».'}
            </p>
            {results && (
              <ul className="mt-4 grid gap-1.5 sm:grid-cols-2" data-testid="list-seo-checks">
                {results.map((r, i) => (
                  <motion.li key={r.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} className="flex items-start gap-2 text-sm">
                    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${r.status === 'ok' ? 'bg-[hsl(152_42%_40%)]' : r.status === 'warn' ? 'bg-accent text-accent-foreground' : 'bg-destructive'}`}>
                      {r.status === 'ok' ? <Check className="h-3 w-3" /> : r.status === 'warn' ? <TriangleAlert className="h-3 w-3" /> : <X className="h-3 w-3" />}
                    </span>
                    <span className="min-w-0"><b>{r.label}</b><span className="block text-xs opacity-65">{r.detail}</span></span>
                  </motion.li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Panel>

      {/* PRO TOOLS */}
      <Panel title="Професійні інструменти" hint="Відкриваються вже налаштованими на ваш сайт" i={1}>
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          <ToolLink testId="tool-gsc-performance" href={gsc('performance/search-analytics')} icon={BarChart3} title="Покази і кліки в Google" text="За якими словами вас шукають і на якому місці" />
          <ToolLink testId="tool-gsc-sitemaps" href={gsc('sitemaps')} icon={ListTree} title="Карта сайту в Search Console" text="Перевірте, що Google прочитав усі сторінки" />
          <ToolLink testId="tool-gsc-inspect" href={inspectUrl(PROPERTY)} icon={FileSearch} title="Попросити Google проіндексувати" text="«Запит на індексування» для головної" />
          <ToolLink testId="tool-rich" href={richUrl(PROPERTY)} icon={Sparkles} title="Тест розширених результатів" text="Ціни, питання і магазин у видачі Google" />
          <ToolLink testId="tool-speed" href={speedUrl(PROPERTY)} icon={Gauge} title="Швидкість на телефоні" text="Оцінка Google PageSpeed для мобільних" />
          <ToolLink testId="tool-site" href={googleQ(`site:${new URL(PROD_URL).host}`)} icon={Search} title="Що вже є в Google" text="Усі сторінки сайту, які Google показує" />
          <ToolLink testId="tool-merchant" href="https://merchants.google.com/" icon={ShoppingBag} title="Google Merchant Center" text="Безкоштовні товари з цінами в «Покупках»" />
          <ToolLink testId="tool-business" href="https://business.google.com/create" icon={MapPin} title="Google Карти (Бізнес-профіль)" text="Магазин на мапі з телефоном і відгуками" />
          <ToolLink testId="tool-ads" href="https://ads.google.com/" icon={Megaphone} title="Google Ads" text="Платна реклама вашої кампанії «тент»" />
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        {/* MERCHANT */}
        <Panel title="Тенти в Google Покупках — безкоштовно" hint="Картки з фото й ціною над звичайними результатами" i={2}>
          <ol className="space-y-3 text-sm">
            {[
              <>Відкрийте <a className="font-bold text-primary underline" href="https://merchants.google.com/" target="_blank" rel="noopener noreferrer">Merchant Center</a> тим самим Google-акаунтом, що й Search Console.</>,
              <>Підтвердіть сайт — він уже підтверджений у Search Console, тож це один клік.</>,
              <>«Товари» → «Додати товари» → «Додати з файлу» → «Посилання на файл» і вставте:</>,
              <>Розклад — щодня. Google сам підтягуватиме ціни та наявність з кабінету.</>,
            ].map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="font-num grid h-6 w-6 shrink-0 place-items-center rounded-sm bg-secondary text-xs font-bold text-accent">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  {step}
                  {i === 2 && (
                    <div className="mt-2 flex items-center gap-2 rounded-sm border-2 border-dashed border-primary/50 bg-primary/[0.05] p-2">
                      <code className="font-num min-w-0 flex-1 truncate text-xs" data-testid="text-feed-url">{FEED_URL}</code>
                      <IconBtn testId="button-copy-feed" label="Копіювати" onClick={() => copy(FEED_URL, 'Посилання на фід')}><Copy className="h-3.5 w-3.5" /> Копіювати</IconBtn>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
            <IconBtn testId="button-open-feed" label="Відкрити фід" href={`${BASE}api/merchant-feed.xml`}><ExternalLink className="h-3.5 w-3.5" /> Відкрити фід</IconBtn>
            <IconBtn testId="button-copy-sitemap" label="Копіювати карту сайту" onClick={() => copy(SITEMAP_URL, 'Карту сайту')}><Copy className="h-3.5 w-3.5" /> Карта сайту</IconBtn>
          </div>
        </Panel>

        {/* KEYWORDS */}
        <Panel title="Де ви в Google" hint="Відкриває пошук як в Україні — знайдіть PLANDEKA" i={3}>
          <div className="flex flex-wrap gap-2">
            {KEYWORDS.map((k) => (
              <a key={k} href={googleQ(k)} target="_blank" rel="noopener noreferrer" data-testid={`link-kw-${k}`}
                className="inline-flex items-center gap-1.5 rounded-sm bg-muted px-3 py-2 text-sm font-semibold transition hover:bg-secondary hover:text-secondary-foreground">
                <Search className="h-3.5 w-3.5 opacity-60" /> {k}
              </a>
            ))}
          </div>
          <p className="mt-4 flex items-start gap-2 rounded-sm bg-accent/25 p-3 text-xs">
            <Zap className="mt-0.5 h-4 w-4 shrink-0" />
            Точні позиції й кількість показів дивіться в «Покази і кліки в Google». Нові сторінки зазвичай зʼявляються в пошуку за 3–14 днів.
          </p>
        </Panel>
      </div>

      {/* SIZE PAGES */}
      <Panel title="Сторінки розмірів" hint="Так кожна сторінка виглядатиме в результатах Google" i={4}>
        {catalog.isLoading ? (
          <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skel key={i} className="h-24" />)}</div>
        ) : catalog.isError ? (
          <ErrorBox onRetry={() => catalog.refetch()} />
        ) : (
          <div className="divide-y divide-border">
            {sizes.map((s) => {
              const url = `${PROD_URL}${sizePath(s.width, s.length)}`;
              const { title, description } = sizeSeo(s);
              const q = `тент ${fmtM(s.width)}х${fmtM(s.length)}`;
              return (
                <div key={s.id} className="grid gap-3 py-4 md:grid-cols-[1fr_auto] md:items-center" data-testid={`row-seo-size-${s.id}`}>
                  <div className="min-w-0 max-w-2xl">
                    <p className="flex items-center gap-2 text-xs text-[#4d5156]">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-primary"><span className="eyelet scale-[0.45]" /></span>
                      <span className="truncate">{new URL(PROD_URL).host} › tent › {sizePath(s.width, s.length).split('/').pop()}</span>
                    </p>
                    <p className="mt-1 truncate text-lg leading-snug text-[#1a0dab]">{title}</p>
                    <p className="line-clamp-2 text-sm text-[#4d5156]">{description}</p>
                    <p className="mt-1 text-xs text-[#4d5156]">
                      {s.prices.map((p) => `${p.densityGrams} г/м²: ${uah(p.price)}`).join(' · ')} · {s.prices.some((p) => p.available) ? 'В наявності' : 'Немає'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 md:max-w-[260px] md:justify-end">
                    <IconBtn testId={`button-seo-open-${s.id}`} label="Відкрити сторінку" href={`${BASE}${sizePath(s.width, s.length).slice(1)}`}><ExternalLink className="h-3.5 w-3.5" /> Відкрити</IconBtn>
                    <IconBtn testId={`button-seo-copy-${s.id}`} label="Копіювати посилання" onClick={() => copy(url, 'Посилання')}><Copy className="h-3.5 w-3.5" /> Посилання</IconBtn>
                    <IconBtn testId={`button-seo-index-${s.id}`} label="Перевірити / запросити індексування" href={inspectUrl(url)}><FileSearch className="h-3.5 w-3.5" /> В індекс</IconBtn>
                    <IconBtn testId={`button-seo-rich-${s.id}`} label="Тест розширених результатів" href={richUrl(url)}><Sparkles className="h-3.5 w-3.5" /> Розмітка</IconBtn>
                    <IconBtn testId={`button-seo-speed-${s.id}`} label="Швидкість" href={speedUrl(url)}><Gauge className="h-3.5 w-3.5" /> Швидкість</IconBtn>
                    <IconBtn testId={`button-seo-search-${s.id}`} label={`Пошук «${q}»`} href={googleQ(q)}><Search className="h-3.5 w-3.5" /> «{q}»</IconBtn>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}
