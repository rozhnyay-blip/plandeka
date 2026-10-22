import { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useGetAdminInventory, useUpdateAdminInventory, getGetAdminInventoryQueryKey, getGetAdminOverviewQueryKey, getGetCatalogQueryKey,
  type InventoryItem,
} from '@workspace/api-client-react';
import { Save, Undo2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { uah, fmtM } from '@/lib/cart';
import { DensityCard } from '@/components/admin/density-card';
import { ErrorBox, Kpi, PageHead, Panel, Skel, num } from '@/components/admin/ui';

const key = (s: number, g: number) => `${s}-${g}`;
const toDraft = (items: InventoryItem[]) =>
  Object.fromEntries(items.map((i) => [key(i.sizeId, i.densityGrams), i.stockQty === null ? '' : String(i.stockQty)]));

export default function AdminInventory() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const inv = useGetAdminInventory();
  const upd = useUpdateAdminInventory();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const inited = useRef(false);

  useEffect(() => {
    if (inv.data && !inited.current) {
      inited.current = true;
      setDraft(toDraft(inv.data.items));
    }
  }, [inv.data]);

  const orig = useMemo(() => (inv.data ? toDraft(inv.data.items) : {}), [inv.data]);
  const changed = Object.keys(draft).filter((k) => draft[k].trim() !== orig[k]);
  const invalid = changed.filter((k) => draft[k].trim() !== '' && !/^\d{1,6}$/.test(draft[k].trim()));

  const save = () => {
    const items = changed.map((k) => {
      const [sizeId, densityGrams] = k.split('-').map(Number);
      const v = draft[k].trim();
      return { sizeId, densityGrams, stockQty: v === '' ? null : Number(v) };
    });
    upd.mutate(
      { data: { items } },
      {
        onSuccess: () => {
          toast({ title: 'Склад оновлено', description: `Змінено позицій: ${items.length}` });
          inited.current = false;
          [getGetAdminInventoryQueryKey(), getGetAdminOverviewQueryKey(), getGetCatalogQueryKey()].forEach((k) => qc.invalidateQueries({ queryKey: k }));
        },
        onError: () => toast({ title: 'Не вдалося зберегти склад', variant: 'destructive' }),
      },
    );
  };

  if (inv.isLoading) return <div className="space-y-3"><Skel className="h-10 w-60" /><Skel className="h-24" /><Skel className="h-96" /></div>;
  if (inv.isError || !inv.data) return <ErrorBox onRetry={() => inv.refetch()} />;

  const { items, totals, densities } = inv.data;
  const sizes = Array.from(new Map(items.map((i) => [i.sizeId, i])).values()).sort((a, b) => a.area - b.area);
  const cell = (s: number, g: number) => items.find((i) => i.sizeId === s && i.densityGrams === g);

  return (
    <div className="pb-20">
      <PageHead kicker="Склад" title="Склад і ціни" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi i={0} tone="dark" testId="kpi-units" label="Штук на складі" value={totals.units} format={num} sub={`${num(totals.areaM2)} м² тенту`} />
        <Kpi i={1} tone="primary" testId="kpi-value-sale" label="Вартість за цінами" value={totals.valueSale} format={uah} />
        <Kpi i={2} testId="kpi-value-cost" label="За собівартістю" value={totals.valueCost} format={uah} sub={totals.valueCost === null ? 'вкажіть собівартість нижче' : undefined} />
        <Kpi i={3} tone="accent" testId="kpi-potential" label="Можливий прибуток" value={totals.potentialProfit} format={uah} />
      </div>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground" data-testid="text-stock-flags">
        <span>Відстежується: <b className="font-num text-foreground">{totals.trackedCount}</b></span>
        <span>Мало (≤5): <b className="font-num text-[hsl(30_90%_40%)]">{totals.lowStockCount}</b></span>
        <span>Закінчились: <b className="font-num text-destructive">{totals.outOfStockCount}</b></span>
      </p>

      <Panel i={2} className="mt-5" title="Залишки по розмірах" hint="Порожньо — не відстежується, завжди в продажу. 0 — «Немає в наявності» на сайті.">
        <div className="-mx-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b-2 border-secondary text-left text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">
                <th className="px-4 py-2">Розмір</th>
                {densities.map((d) => <th key={d.grams} className="px-2 py-2">{d.grams} г/м²</th>)}
              </tr>
            </thead>
            <tbody>
              {sizes.map((s) => (
                <tr key={s.sizeId} className="border-b border-border">
                  <td className="px-4 py-2">
                    <p className="font-display font-bold">{fmtM(s.width)}×{fmtM(s.length)} м</p>
                    <p className="font-num text-[11px] text-muted-foreground">{fmtM(s.area)} м²</p>
                  </td>
                  {densities.map((d) => {
                    const it = cell(s.sizeId, d.grams);
                    if (!it) return <td key={d.grams} className="px-2 text-muted-foreground">—</td>;
                    const k = key(s.sizeId, d.grams);
                    const v = draft[k] ?? '';
                    const n = v.trim() === '' ? null : Number(v);
                    const dirty = v.trim() !== orig[k];
                    const bad = invalid.includes(k);
                    const tone = n === null ? '' : n === 0 ? 'bg-destructive/10' : n <= 5 ? 'bg-accent/25' : '';
                    return (
                      <td key={d.grams} className="px-2 py-2 align-top">
                        <div className="flex items-center gap-2">
                          <input
                            value={v}
                            onChange={(e) => setDraft((p) => ({ ...p, [k]: e.target.value }))}
                            inputMode="numeric"
                            placeholder="∞"
                            data-testid={`input-stock-${k}`}
                            className={`font-num w-20 rounded-sm border-2 px-2 py-1.5 text-center font-bold outline-none transition focus:border-primary ${tone} ${bad ? 'border-destructive' : dirty ? 'border-primary' : 'border-input bg-background'}`}
                          />
                          <div className="text-[11px] leading-tight text-muted-foreground">
                            <p className="font-num">{uah(it.salePrice)}</p>
                            <p>продано {it.soldLast30} / 30 дн</p>
                          </div>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <h2 className="mt-8 text-xs font-extrabold uppercase tracking-[0.16em]">Ціна і собівартість за м²</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {densities.map((d) => <DensityCard key={d.grams} d={d} />)}
      </div>

      {changed.length > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-30 px-4 md:bottom-4 md:left-[236px]">
          <div className="rise mx-auto flex max-w-xl items-center gap-3 rounded-sm border-2 border-secondary bg-secondary p-3 text-secondary-foreground shadow-2xl">
            <p className="flex-1 text-sm font-semibold">Змінено: <b className="font-num text-accent">{changed.length}</b>{invalid.length > 0 && <span className="text-accent"> · лише цілі числа</span>}</p>
            <button onClick={() => setDraft(toDraft(items))} className="inline-flex items-center gap-1 px-2 text-sm opacity-80" data-testid="button-reset-stock"><Undo2 className="h-4 w-4" /> Скасувати</button>
            <button onClick={save} disabled={upd.isPending || invalid.length > 0} data-testid="button-save-stock" className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">
              <Save className="h-4 w-4" /> {upd.isPending ? 'Зберігаємо…' : 'Зберегти'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
