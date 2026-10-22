import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useUpdateAdminDensity, getGetAdminInventoryQueryKey, getGetAdminOverviewQueryKey, getGetCatalogQueryKey, type AdminDensity,
} from '@workspace/api-client-react';
import { AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function DensityCard({ d }: { d: AdminDensity }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const upd = useUpdateAdminDensity();
  const [price, setPrice] = useState(String(d.pricePerM2));
  const [cost, setCost] = useState(d.costPerM2 === null ? '' : String(d.costPerM2));
  const p = Number(price.replace(',', '.'));
  const c = cost.trim() === '' ? null : Number(cost.replace(',', '.'));
  const valid = p >= 1 && p <= 10000 && (c === null || (c >= 0 && c <= 10000));
  const priceChanged = p !== d.pricePerM2;
  const dirty = priceChanged || c !== d.costPerM2;
  // Націнка рахується від собівартості: (ціна − собівартість) / собівартість.
  const profitPerM2 = c !== null && p > 0 ? Math.round((p - c) * 100) / 100 : null;
  const markup = profitPerM2 !== null && c !== null && c > 0 ? (profitPerM2 / c) * 100 : null;
  const pct = (v: number) => v.toLocaleString('uk-UA', { maximumFractionDigits: 1 });

  const save = () =>
    upd.mutate(
      { grams: d.grams, data: { pricePerM2: p, costPerM2: c } },
      {
        onSuccess: () => {
          toast({ title: `${d.title} ${d.grams} г/м² збережено`, description: priceChanged ? 'Нова ціна вже на сайті' : undefined });
          [getGetAdminInventoryQueryKey(), getGetAdminOverviewQueryKey(), getGetCatalogQueryKey()].forEach((k) => qc.invalidateQueries({ queryKey: k }));
        },
        onError: () => toast({ title: 'Не вдалося зберегти', variant: 'destructive' }),
      },
    );

  const field = 'font-num mt-1 w-full rounded-sm border-2 border-input bg-background px-3 py-2 text-base font-bold outline-none focus:border-primary';
  return (
    <div className="rounded-sm border-2 border-border bg-card p-4" data-testid={`card-density-${d.grams}`}>
      <div className="flex items-baseline justify-between">
        <p className="font-display text-lg font-black">{d.title}</p>
        <p className="font-num text-sm font-bold text-primary">{d.grams} г/м²</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="text-xs font-bold">Ціна продажу, грн/м²
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" className={field} data-testid={`input-price-${d.grams}`} />
        </label>
        <label className="text-xs font-bold">Собівартість, грн/м²
          <input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="не вказано" className={field} data-testid={`input-cost-${d.grams}`} />
        </label>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {profitPerM2 !== null ? (
          <>
            {markup !== null && <>Націнка: <b className="font-num text-foreground">{pct(markup)}%</b> · </>}
            Прибуток: <b className="font-num text-foreground">{profitPerM2.toLocaleString('uk-UA', { maximumFractionDigits: 2 })} грн</b> з кожного м²
          </>
        ) : 'Вкажіть собівартість — і кабінет порахує прибуток.'}
      </p>
      {priceChanged && valid && (
        <p className="mt-2 flex items-start gap-1.5 rounded-sm bg-accent/25 p-2 text-xs font-semibold">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Нова ціна одразу з'явиться на сайті для всіх розмірів цієї щільності.
        </p>
      )}
      <button
        onClick={save}
        disabled={!dirty || !valid || upd.isPending}
        data-testid={`button-save-density-${d.grams}`}
        className="mt-3 w-full rounded-sm bg-secondary py-2.5 text-sm font-bold text-secondary-foreground transition active:scale-[0.98] disabled:opacity-40"
      >
        {upd.isPending ? 'Зберігаємо…' : !valid ? 'Перевірте числа' : 'Зберегти'}
      </button>
    </div>
  );
}
