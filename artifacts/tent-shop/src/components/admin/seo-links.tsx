import { useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Copy, ExternalLink, FileSearch, Gauge, Link2, Loader2, Pencil, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import {
  useListAdminSeoPages, getListAdminSeoPagesQueryKey, useCreateAdminSeoPage, useUpdateAdminSeoPage, useDeleteAdminSeoPage,
  type SeoPage, type TentSize,
} from '@workspace/api-client-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { CountUp, Panel, Skel, num } from '@/components/admin/ui';
import { PROD_URL } from '@/lib/seo';
import { buildTentPageSeo } from '@workspace/seo-content';
import { fmtM, uah } from '@/lib/cart';
import { defaultIntro } from '@/pages/seo-landing';

const BASE = import.meta.env.BASE_URL;
const PROPERTY = `${PROD_URL}/`;
const HOST = new URL(PROD_URL).host;
const enc = encodeURIComponent;
const inspectUrl = (url: string) => `https://search.google.com/search-console/inspect?resource_id=${enc(PROPERTY)}&id=${enc(url)}`;
const richUrl = (url: string) => `https://search.google.com/test/rich-results?url=${enc(url)}`;
const speedUrl = (url: string) => `https://pagespeed.web.dev/report?url=${enc(url)}&form_factor=mobile`;
const googleQ = (q: string) => `https://www.google.com/search?q=${enc(q)}&hl=uk&gl=ua`;

type Size = TentSize;

/** Ready-made ideas: title + which sizes (by area, m²) usually fit. */
const IDEAS: { title: string; min: number; max: number }[] = [
  { title: 'Тент для сіна', min: 40, max: 1000 },
  { title: 'Тент на причіп', min: 6, max: 20 },
  { title: 'Тент для дров', min: 12, max: 48 },
  { title: 'Тент на дах', min: 30, max: 1000 },
  { title: 'Тент для будівництва', min: 20, max: 120 },
  { title: 'Тент для басейну', min: 15, max: 60 },
  { title: 'Тент на авто', min: 15, max: 60 },
  { title: 'Брезент водонепроникний', min: 12, max: 120 },
  { title: 'Навіс з тенту', min: 12, max: 60 },
  { title: 'Тентове полотно', min: 6, max: 1000 },
  { title: 'Сіра плівка для накриття', min: 6, max: 60 },
];

export function IconBtn({ href, onClick, label, children, testId, danger }: { href?: string; onClick?: () => void; label: string; children: ReactNode; testId: string; danger?: boolean }) {
  const cls = `inline-flex items-center gap-1.5 rounded-sm border border-border px-2.5 py-1.5 text-xs font-bold transition ${danger ? 'hover:border-destructive hover:text-destructive' : 'hover:border-primary hover:text-primary'}`;
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" title={label} className={cls} data-testid={testId}>{children}</a>
  ) : (
    <button type="button" onClick={onClick} title={label} className={cls} data-testid={testId}>{children}</button>
  );
}

function Snippet({ path, title, description, meta }: { path: string; title: string; description: string; meta?: string }) {
  return (
    <div className="min-w-0 max-w-2xl">
      <p className="flex items-center gap-2 text-xs text-[#4d5156]">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary"><span className="eyelet scale-[0.45]" /></span>
        <span className="truncate">{HOST} › {path.split('/').filter(Boolean).join(' › ')}</span>
      </p>
      <p className="mt-1 truncate text-lg leading-snug text-[#1a0dab]">{title}</p>
      <p className="line-clamp-2 text-sm text-[#4d5156]">{description}</p>
      {meta && <p className="mt-1 text-xs text-[#4d5156]">{meta}</p>}
    </div>
  );
}

function LinkTools({ path, query, id, onCopy, children }: { path: string; query: string; id: string; onCopy: (url: string) => void; children?: ReactNode }) {
  const url = `${PROD_URL}${path}`;
  return (
    <div className="flex flex-wrap gap-1.5 md:max-w-[270px] md:justify-end">
      <IconBtn testId={`button-seo-open-${id}`} label="Відкрити сторінку" href={`${BASE}${path.slice(1)}`}><ExternalLink className="h-3.5 w-3.5" /> Відкрити</IconBtn>
      <IconBtn testId={`button-seo-copy-${id}`} label="Копіювати посилання" onClick={() => onCopy(url)}><Copy className="h-3.5 w-3.5" /> Посилання</IconBtn>
      <IconBtn testId={`button-seo-index-${id}`} label="Перевірити / запросити індексування" href={inspectUrl(url)}><FileSearch className="h-3.5 w-3.5" /> В індекс</IconBtn>
      <IconBtn testId={`button-seo-rich-${id}`} label="Тест розширених результатів" href={richUrl(url)}><Sparkles className="h-3.5 w-3.5" /> Розмітка</IconBtn>
      <IconBtn testId={`button-seo-speed-${id}`} label="Швидкість" href={speedUrl(url)}><Gauge className="h-3.5 w-3.5" /> Швидкість</IconBtn>
      <IconBtn testId={`button-seo-search-${id}`} label={`Пошук «${query}»`} href={googleQ(query)}><Search className="h-3.5 w-3.5" /> «{query}»</IconBtn>
      {children}
    </div>
  );
}

function Stat({ label, value, tone, testId }: { label: string; value: number; tone?: 'primary'; testId: string }) {
  return (
    <div className={`rounded-sm p-3.5 ${tone ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
      <p className="font-num text-3xl font-bold" data-testid={testId}><CountUp value={value} format={num} /></p>
      <p className={`text-xs font-semibold ${tone ? 'opacity-85' : 'text-muted-foreground'}`}>{label}</p>
    </div>
  );
}

type Draft = { id?: number; title: string; intro: string; sizeIds: number[] };

function PageForm({ sizes, initial, onDone }: { sizes: Size[]; initial: Draft; onDone: (saved: SeoPage, created: boolean) => void }) {
  const [draft, setDraft] = useState<Draft>(initial);
  const [error, setError] = useState('');
  const create = useCreateAdminSeoPage();
  const update = useUpdateAdminSeoPage();
  const busy = create.isPending || update.isPending;
  const toggle = (id: number) => setDraft((d) => ({ ...d, sizeIds: d.sizeIds.includes(id) ? d.sizeIds.filter((x) => x !== id) : [...d.sizeIds, id] }));
  const pickIdea = (idea: (typeof IDEAS)[number]) =>
    setDraft((d) => ({ ...d, title: idea.title, sizeIds: sizes.filter((s) => s.area >= idea.min && s.area <= idea.max).map((s) => s.id) }));
  const field = 'mt-1 w-full rounded-sm border-2 border-input bg-background px-3 py-2.5 text-base outline-none focus:border-primary';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (draft.title.trim().length < 3) return setError('Напишіть назву сторінки, наприклад «Тент для сіна».');
    if (!draft.sizeIds.length) return setError('Оберіть хоча б один розмір.');
    // Keep the owner's order but match catalog order for a tidy page.
    const data = { title: draft.title, intro: draft.intro, sizeIds: sizes.filter((s) => draft.sizeIds.includes(s.id)).map((s) => s.id) };
    const onError = (err: unknown) => setError((err as { data?: { error?: string } }).data?.error || 'Не вдалося зберегти. Спробуйте ще раз.');
    if (draft.id) update.mutate({ id: draft.id, data }, { onSuccess: (p) => onDone(p, false), onError });
    else create.mutate({ data }, { onSuccess: (p) => onDone(p, true), onError });
  };

  return (
    <form onSubmit={submit} className="space-y-4" data-testid="form-seo-page">
      {!draft.id && (
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Готові ідеї</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {IDEAS.map((idea) => (
              <button type="button" key={idea.title} onClick={() => pickIdea(idea)} data-testid={`button-idea-${idea.title}`}
                className={`rounded-sm px-2.5 py-1.5 text-xs font-bold transition ${draft.title === idea.title ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-secondary hover:text-secondary-foreground'}`}>
                {idea.title}
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="block text-sm font-bold">Назва сторінки — те, що шукають у Google
        <input value={draft.title} maxLength={80} onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          placeholder="Тент для сіна" className={field} data-testid="input-seo-title" />
      </label>
      <label className="block text-sm font-bold">Текст (необовʼязково)
        <textarea value={draft.intro} maxLength={1500} rows={4} onChange={(e) => setDraft({ ...draft, intro: e.target.value })}
          placeholder={defaultIntro(draft.title.trim() || 'Тент для сіна')} className={`${field} text-sm`} data-testid="input-seo-intro" />
        <span className="mt-1 block text-xs font-normal text-muted-foreground">Якщо залишити порожнім, з'явиться текст як у підказці. Свої слова Google любить більше.</span>
      </label>
      <div>
        <p className="text-sm font-bold">Які розміри показати <span className="font-normal text-muted-foreground">· обрано {draft.sizeIds.length}</span></p>
        <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-5">
          {sizes.map((s) => {
            const on = draft.sizeIds.includes(s.id);
            return (
              <button type="button" key={s.id} onClick={() => toggle(s.id)} aria-pressed={on} data-testid={`button-seo-size-${s.id}`}
                className={`rounded-sm border-2 px-2 py-2 text-left transition ${on ? 'border-primary bg-primary/10' : 'border-border hover:border-secondary/50'}`}>
                <span className="font-display block text-sm font-black">{fmtM(s.width)}×{fmtM(s.length)}</span>
                <span className="font-num block text-[11px] text-muted-foreground">{fmtM(s.area)} м²</span>
              </button>
            );
          })}
        </div>
      </div>
      {error && <p className="rounded-sm bg-destructive/10 p-3 text-sm font-semibold text-destructive" data-testid="text-seo-form-error">{error}</p>}
      <button type="submit" disabled={busy} data-testid="button-seo-save"
        className="flex w-full items-center justify-center gap-2 rounded-sm bg-primary py-3.5 font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-60">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
        {draft.id ? 'Зберегти зміни' : 'Створити посилання'}
      </button>
    </form>
  );
}

export function SeoLinks({ sizes, loading, i }: { sizes: Size[]; loading: boolean; i: number }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const pages = useListAdminSeoPages();
  const del = useDeleteAdminSeoPage();
  const [form, setForm] = useState<Draft | null>(null);
  const [removing, setRemoving] = useState<SeoPage | null>(null);
  const list = pages.data ?? [];
  // Densities come from the sizes' price rows, so the preview always matches the catalog.
  const densities = [...new Set(sizes.flatMap((s) => s.prices.map((p) => p.densityGrams)))].sort((a, b) => a - b).map((grams) => ({ grams }));
  const sizePages = sizes.flatMap((s) =>
    [null, ...s.prices.map((p) => p.densityGrams)].map((grams) => ({ s, seo: buildTentPageSeo({ size: s, sizes, densities, grams, origin: PROD_URL }) })),
  );
  const total = 1 + sizePages.length + list.length;

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: 'Посилання скопійовано', description: text });
    } catch {
      toast({ title: 'Не вдалося скопіювати', description: text, variant: 'destructive' });
    }
  };

  const done = (saved: SeoPage, created: boolean) => {
    setForm(null);
    void qc.invalidateQueries({ queryKey: getListAdminSeoPagesQueryKey() });
    const url = `${PROD_URL}/tenty/${saved.slug}`;
    toast({ title: created ? 'Посилання створено' : 'Зміни збережено', description: created ? `${url} — після публікації натисніть «В індекс», щоб Google знайшов швидше.` : url });
  };

  return (
    <Panel
      title="Посилання в Google"
      hint="Кожне посилання — окрема сторінка, яку Google може показати в пошуку"
      i={i}
      className="min-w-0"
      action={
        <button onClick={() => setForm({ title: '', intro: '', sizeIds: [] })} disabled={loading} data-testid="button-create-link"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-sm bg-primary px-3.5 py-2 text-sm font-bold text-primary-foreground transition hover:brightness-110 active:scale-[0.97] disabled:opacity-60">
          <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Створити посилання</span><span className="sm:hidden">Створити</span>
        </button>
      }
    >
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat tone="primary" label="Усього посилань" value={loading || pages.isLoading ? 0 : total} testId="stat-links-total" />
        <Stat label="Головна" value={1} testId="stat-links-home" />
        <Stat label="Сторінки розмірів" value={sizePages.length} testId="stat-links-sizes" />
        <Stat label="Ваші сторінки" value={list.length} testId="stat-links-custom" />
      </div>

      <h3 className="mt-6 text-xs font-extrabold uppercase tracking-[0.16em]">Ваші сторінки · {list.length}</h3>
      {pages.isLoading ? (
        <Skel className="mt-3 h-20" />
      ) : list.length === 0 ? (
        <button onClick={() => setForm({ title: '', intro: '', sizeIds: [] })} disabled={loading} data-testid="button-create-link-empty"
          className="mt-3 flex w-full flex-col items-center gap-1 rounded-sm border-2 border-dashed border-primary/50 p-6 text-center transition hover:bg-primary/[0.05]">
          <Plus className="h-6 w-6 text-primary" />
          <span className="font-bold">Створіть першу сторінку під запит</span>
          <span className="text-xs text-muted-foreground">Наприклад «Тент для сіна» або «Тент на причіп» — з підібраними розмірами й цінами</span>
        </button>
      ) : (
        <div className="divide-y divide-border">
          {list.map((p) => {
            const path = `/tenty/${p.slug}`;
            const picked = sizes.filter((s) => p.sizeIds.includes(s.id));
            const prices = picked.flatMap((s) => s.prices.filter((x) => x.available).map((x) => x.price));
            const intro = (p.intro || defaultIntro(p.title)).replace(/\s+/g, ' ');
            return (
              <div key={p.id} className="grid gap-3 py-4 md:grid-cols-[1fr_auto] md:items-center" data-testid={`row-seo-page-${p.id}`}>
                <Snippet
                  path={path}
                  title={`${p.title} — купити${prices.length ? `, ціна від ${Math.min(...prices)} грн` : ''} | PLANDEKA`}
                  description={intro}
                  meta={`${picked.length} розмірів: ${picked.map((s) => `${fmtM(s.width)}×${fmtM(s.length)}`).join(', ')}`}
                />
                <LinkTools path={path} query={p.title.toLowerCase()} id={`page-${p.id}`} onCopy={copy}>
                  <IconBtn testId={`button-seo-edit-${p.id}`} label="Змінити" onClick={() => setForm({ id: p.id, title: p.title, intro: p.intro, sizeIds: p.sizeIds })}><Pencil className="h-3.5 w-3.5" /> Змінити</IconBtn>
                  <IconBtn testId={`button-seo-delete-${p.id}`} label="Видалити" danger onClick={() => setRemoving(p)}><Trash2 className="h-3.5 w-3.5" /> Видалити</IconBtn>
                </LinkTools>
              </div>
            );
          })}
        </div>
      )}

      <h3 className="mt-6 text-xs font-extrabold uppercase tracking-[0.16em]">Сторінки розмірів · {sizePages.length}</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">Створюються самі: для кожного розміру — загальна сторінка й окрема сторінка під кожну щільність</p>
      {loading ? (
        <div className="mt-3 space-y-3">{Array.from({ length: 3 }).map((_, k) => <Skel key={k} className="h-24" />)}</div>
      ) : (
        <div className="divide-y divide-border">
          {sizePages.map(({ s, seo }) => {
            const own = seo.siblings.find((x) => x.active);
            const id = seo.grams == null ? String(s.id) : `${s.id}-${seo.grams}`;
            return (
              <div key={seo.path} className={`grid gap-3 py-4 md:grid-cols-[1fr_auto] md:items-center ${seo.grams != null ? 'md:pl-6' : ''}`} data-testid={`row-seo-size-${id}`}>
                <Snippet path={seo.path} title={seo.title} description={seo.description}
                  meta={own
                    ? `${seo.grams} г/м²: ${uah(own.price)} · ${own.available ? 'В наявності' : 'Немає'}`
                    : `${s.prices.map((p) => `${p.densityGrams} г/м²: ${uah(p.price)}`).join(' · ')} · ${s.prices.some((p) => p.available) ? 'В наявності' : 'Немає'}`} />
                <LinkTools path={seo.path} query={`тент ${fmtM(s.width)}х${fmtM(s.length)}${seo.grams != null ? ` ${seo.grams}` : ''}`} id={id} onCopy={copy} />
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-black">{form?.id ? 'Змінити сторінку' : 'Нове посилання'}</DialogTitle>
            <DialogDescription>Сторінка під конкретний запит з підібраними розмірами і живими цінами. Вона сама потрапить у карту сайту для Google.</DialogDescription>
          </DialogHeader>
          {form && <PageForm key={form.id ?? 'new'} sizes={sizes} initial={form} onDone={done} />}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Видалити «{removing?.title}»?</AlertDialogTitle>
            <AlertDialogDescription>Сторінка зникне з сайту і з карти сайту. Якщо Google її вже знайшов, він прибере її з пошуку за кілька днів.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-seo-delete-cancel">Скасувати</AlertDialogCancel>
            <AlertDialogAction data-testid="button-seo-delete-confirm" className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                const p = removing;
                if (!p) return;
                del.mutate({ id: p.id }, {
                  onSuccess: () => { void qc.invalidateQueries({ queryKey: getListAdminSeoPagesQueryKey() }); toast({ title: 'Сторінку видалено' }); },
                  onError: () => toast({ title: 'Не вдалося видалити', variant: 'destructive' }),
                });
              }}>
              Видалити
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Panel>
  );
}
