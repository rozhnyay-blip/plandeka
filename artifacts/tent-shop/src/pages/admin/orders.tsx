import { useEffect, useState } from 'react';
import { useSearch } from 'wouter';
import { Search, X } from 'lucide-react';
import { useListAdminOrders, getListAdminOrdersQueryKey, type ListAdminOrdersStatus } from '@workspace/api-client-react';
import { uah } from '@/lib/cart';
import { OrderCard } from '@/components/admin/order-card';
import { PaymentSettings } from '@/components/admin/payment-settings';
import { Empty, ErrorBox, PageHead, STATUS, STATUS_ORDER, Skel } from '@/components/admin/ui';

export default function AdminOrders() {
  const search = useSearch();
  const initialQ = new URLSearchParams(search).get('q') ?? '';
  const [status, setStatus] = useState<ListAdminOrdersStatus | 'all'>('all');
  const [q, setQ] = useState(initialQ);
  const [dq, setDq] = useState(initialQ);
  const [open, setOpen] = useState<string | null>(initialQ || null);

  useEffect(() => {
    const t = setTimeout(() => setDq(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const params = { ...(status !== 'all' ? { status } : {}), ...(dq ? { q: dq } : {}) };
  const orders = useListAdminOrders(params, { query: { queryKey: getListAdminOrdersQueryKey(params), refetchInterval: 30000 } });
  const list = orders.data ?? [];
  const sum = list.filter((o) => o.status !== 'cancelled').reduce((a, o) => a + o.total, 0);

  return (
    <div>
      <PageHead kicker="Замовлення" title="Усі замовлення">
        {orders.data && <p className="font-num text-sm text-muted-foreground" data-testid="text-orders-summary">{list.length} шт · {uah(sum)}</p>}
      </PageHead>

      <PaymentSettings />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Номер, ім'я, телефон або місто"
            data-testid="input-search-orders"
            className="w-full rounded-sm border-2 border-input bg-card py-2.5 pl-9 pr-9 text-sm outline-none focus:border-primary"
          />
          {q && <button onClick={() => setQ('')} aria-label="Очистити" className="absolute right-2 top-1/2 -translate-y-1/2 p-1" data-testid="button-clear-search"><X className="h-4 w-4" /></button>}
        </label>
        <div className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          {(['all', ...STATUS_ORDER] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              data-testid={`filter-status-${s}`}
              className={`shrink-0 rounded-sm border-2 px-3 py-2 text-xs font-bold transition ${status === s ? 'border-secondary bg-secondary text-secondary-foreground' : 'border-border bg-card hover:border-secondary/50'}`}
            >
              {s === 'all' ? 'Усі' : STATUS[s].label}
            </button>
          ))}
        </div>
      </div>

      {orders.isLoading ? (
        <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skel key={i} className="h-[68px]" />)}</div>
      ) : orders.isError ? (
        <ErrorBox onRetry={() => orders.refetch()} />
      ) : !list.length ? (
        dq || status !== 'all' ? (
          <Empty title="Нічого не знайдено" text="Спробуйте інший запит або скиньте фільтр.">
            <button onClick={() => { setQ(''); setStatus('all'); }} className="mt-4 rounded-sm bg-secondary px-4 py-2 text-sm font-bold text-secondary-foreground" data-testid="button-reset-filters">Скинути</button>
          </Empty>
        ) : (
          <Empty title="Замовлень ще немає" text="Як тільки покупець оформить замовлення на сайті, воно з'явиться тут — з телефоном, адресою і всім необхідним." />
        )
      ) : (
        <ul className="space-y-2">
          {list.map((o, i) => (
            <OrderCard key={o.orderNumber} order={o} i={i} open={open === o.orderNumber} onToggle={() => setOpen(open === o.orderNumber ? null : o.orderNumber)} />
          ))}
        </ul>
      )}
    </div>
  );
}
