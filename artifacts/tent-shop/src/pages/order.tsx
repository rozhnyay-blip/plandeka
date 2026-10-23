import { useLayoutEffect } from 'react';
import { Link, useParams } from 'wouter';
import { PhoneCall } from 'lucide-react';
import { useGetOrder, getGetOrderQueryKey } from '@workspace/api-client-react';
import { Skeleton } from '@/components/ui/skeleton';
import { uah, fmtM } from '@/lib/cart';
import { ManualPayment } from '@/components/manual-payment';

export default function OrderPage() {
  const { orderNumber = '' } = useParams<{ orderNumber: string }>();
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [orderNumber]);
  const q = useGetOrder(orderNumber, { query: { enabled: !!orderNumber, queryKey: getGetOrderQueryKey(orderNumber), refetchInterval: 15000 } });
  const o = q.data;

  if (q.isLoading) return <div className="mx-auto max-w-2xl space-y-4 px-4 py-16"><Skeleton className="h-40" /><Skeleton className="h-64" /></div>;
  if (q.isError || !o) {
    const msg = (q.error as { data?: { error?: string } } | null)?.data?.error;
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-black">Замовлення не знайдено</h1>
        <p className="mt-2 text-muted-foreground">{msg || 'Перевірте номер або спробуйте пізніше.'}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={() => q.refetch()} data-testid="button-retry-order" className="rounded-sm bg-secondary px-5 py-3 font-bold text-secondary-foreground">Спробувати ще</button>
          <Link href="/" className="rounded-sm border-2 border-secondary px-5 py-3 font-bold">На головну</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="rise rounded-sm bg-secondary p-6 text-secondary-foreground sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Замовлення прийнято</p>
        <h1 className="font-display mt-3 text-3xl font-black sm:text-4xl">Дякуємо, {o.customerName.split(' ')[0]}!</h1>
        <p className="mt-3 flex items-start gap-2 opacity-85"><PhoneCall className="mt-1 h-4 w-4 shrink-0 text-accent" /> Ми зателефонуємо на {o.phone} для підтвердження.</p>
        <p className="mt-6 text-xs uppercase tracking-widest opacity-60">Номер замовлення</p>
        <p className="font-num text-3xl font-bold text-accent" data-testid="text-order-number">{o.orderNumber}</p>
      </div>
      <div className="tape h-2" />

      <div className="rise mt-6 rounded-sm border-2 border-border bg-card" style={{ animationDelay: '.1s' }}>
        <ul className="divide-y divide-border">
          {o.items.map((it, i) => (
            <li key={i} className="flex items-center justify-between gap-3 p-4" data-testid={`row-order-item-${i}`}>
              <div>
                <p className="font-display font-bold">{fmtM(it.width)}×{fmtM(it.length)} м</p>
                <p className="text-xs text-muted-foreground">{it.densityGrams} г/м² · {fmtM(it.area)} м² · {it.quantity} × {uah(it.unitPrice)}</p>
              </div>
              <p className="font-num font-bold">{uah(it.lineTotal)}</p>
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between border-t-2 border-dashed border-border p-4">
          <span className="font-bold">{o.paidAt || o.status === 'cancelled' ? 'Сума замовлення' : 'До сплати'}</span>
          <span className="font-num text-3xl font-bold text-primary" data-testid="text-order-total">{uah(o.total)}</span>
        </div>
      </div>

      <dl className="rise mt-6 grid gap-4 rounded-sm border-2 border-border bg-card p-5 sm:grid-cols-2" style={{ animationDelay: '.2s' }}>
        <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Місто</dt><dd className="font-bold">{o.city}</dd></div>
        <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Нова Пошта</dt><dd className="font-bold">{o.novaPoshtaBranch}</dd></div>
        <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Оплата</dt><dd className="font-bold">{o.paymentMethod === 'cod' ? 'Накладений платіж' : 'Передоплата за реквізитами'}</dd></div>
        <div><dt className="text-xs uppercase tracking-wider text-muted-foreground">Дата</dt><dd className="font-bold">{new Date(o.createdAt).toLocaleString('uk-UA', { dateStyle: 'medium', timeStyle: 'short' })}</dd></div>
        {o.comment && <div className="sm:col-span-2"><dt className="text-xs uppercase tracking-wider text-muted-foreground">Коментар</dt><dd>{o.comment}</dd></div>}
      </dl>

      <ManualPayment order={o} />

      <Link href="/" data-testid="link-home-after-order" className="mt-8 block rounded-sm bg-primary py-4 text-center font-bold text-primary-foreground">Повернутися до каталогу</Link>
    </div>
  );
}
