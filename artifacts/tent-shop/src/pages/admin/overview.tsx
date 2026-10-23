import { useState } from 'react';
import { Link } from 'wouter';
import { ArrowRight, PhoneCall } from 'lucide-react';
import {
  useGetAdminOverview, getGetAdminOverviewQueryKey, useListAdminOrders, getListAdminOrdersQueryKey,
} from '@workspace/api-client-react';
import { uah, fmtM } from '@/lib/cart';
import { DailyChart } from '@/components/admin/daily-chart';
import { Bars, Delta, Empty, ErrorBox, Kpi, PageHead, Panel, PeriodSwitch, STATUS, STATUS_ORDER, Skel, KYIV, ago, num, pct } from '@/components/admin/ui';

function greeting() {
  const h = Number(new Date().toLocaleString('en-GB', { timeZone: KYIV, hour: '2-digit', hour12: false }));
  if (h < 5) return 'Доброї ночі';
  if (h < 12) return 'Доброго ранку';
  if (h < 18) return 'Доброго дня';
  return 'Доброго вечора';
}

export default function AdminOverview() {
  const [days, setDays] = useState(30);
  const params = { days };
  const ov = useGetAdminOverview(params, { query: { queryKey: getGetAdminOverviewQueryKey(params), refetchInterval: 60000 } });
  const np = { status: 'new' as const };
  const fresh = useListAdminOrders(np, { query: { queryKey: getListAdminOrdersQueryKey(np), refetchInterval: 30000 } });
  const today = new Date().toLocaleDateString('uk-UA', { timeZone: KYIV, weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div>
      <PageHead kicker={today} title={`${greeting()}!`}>
        <PeriodSwitch value={days} onChange={setDays} />
      </PageHead>

      {ov.isLoading ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skel key={i} className="h-24" />)}</div>
      ) : ov.isError || !ov.data ? (
        <ErrorBox onRetry={() => ov.refetch()} />
      ) : (
        (() => {
          const o = ov.data;
          const totalStatus = o.statusCounts.reduce((a, s) => a + s.count, 0);
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-5">
                <Kpi i={0} tone="primary" testId="kpi-revenue" label="Виручка" value={o.revenue} format={uah} delta={o.days !== 0 ? <Delta cur={o.revenue} prev={o.revenuePrev} /> : undefined} sub={o.days === 0 ? 'за весь час' : `було ${uah(o.revenuePrev)}`} />
                <Kpi i={1} testId="kpi-orders" label="Замовлення" value={o.orders} format={num} delta={o.days !== 0 ? <Delta cur={o.orders} prev={o.ordersPrev} /> : undefined} />
                <Kpi i={2} testId="kpi-avg" label="Середній чек" value={o.avgOrder} format={uah} />
                <Kpi i={3} testId="kpi-visitors" label="Відвідувачі" value={o.visitors} format={num} delta={o.days !== 0 ? <Delta cur={o.visitors} prev={o.visitorsPrev} /> : undefined} />
                <Kpi i={4} testId="kpi-conversion" label="Конверсія" value={o.conversionRate} format={pct} sub="відвідувачів замовили" />
                <Kpi i={5} tone="dark" testId="kpi-profit" label="Орієнт. прибуток" value={o.estimatedProfit} format={uah}
                  sub={o.estimatedProfit === null ? <Link href="/admin/inventory" className="underline">вкажіть собівартість</Link> : 'виручка мінус закупівля'} />
                <Kpi i={6} testId="kpi-stock" label="Склад за цінами" value={o.stockValue} format={uah} sub={o.stockValueCost !== null ? `закупка ${uah(o.stockValueCost)}` : undefined} />
                <Kpi i={7} tone="accent" testId="kpi-live" label="Зараз на сайті" value={o.liveNow} format={num} sub={<Link href="/admin/visitors" className="underline">дивитись</Link>} />
                <Kpi i={8} testId="kpi-phone" label="Дзвінки з сайту" value={o.phoneClicks} format={num} sub="натиснули номер" />
                <Kpi i={9} testId="kpi-new" label="Нові, чекають" value={o.newOrders} format={num} sub="за весь час" />
              </div>

              <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
                <Panel i={2} title="По днях" hint={o.days === 0 ? 'За весь час, час Києва' : `Останні ${o.days} днів, час Києва`}>
                  <DailyChart data={o.daily} />
                </Panel>
                <Panel i={3} title="Потребує уваги" hint="Нові замовлення — зателефонуйте" action={<Link href="/admin/orders" className="text-xs font-bold text-primary" data-testid="link-all-orders">Усі <ArrowRight className="inline h-3 w-3" /></Link>}>
                  {fresh.isLoading ? <Skel className="h-40" /> : fresh.isError ? <ErrorBox onRetry={() => fresh.refetch()} /> : !fresh.data?.length ? (
                    <Empty title="Усе оброблено" text="Нових замовлень немає. Щойно хтось замовить — воно з'явиться тут." />
                  ) : (
                    <ul className="divide-y divide-border">
                      {fresh.data.slice(0, 6).map((ord) => (
                        <li key={ord.orderNumber} className="flex items-center gap-3 py-2.5" data-testid={`row-attention-${ord.orderNumber}`}>
                          <Link href={`/admin/orders?q=${encodeURIComponent(ord.orderNumber)}`} className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold">{ord.customerName} <span className="font-num text-xs font-normal text-muted-foreground">№{ord.orderNumber}</span></p>
                            <p className="text-xs text-muted-foreground">{ord.city} · {ago(ord.createdAt)}</p>
                          </Link>
                          <span className="font-num text-sm font-bold">{uah(ord.total)}</span>
                          <a href={`tel:${ord.phone.replace(/[^\d+]/g, '')}`} aria-label="Зателефонувати" className="grid h-9 w-9 place-items-center rounded-sm bg-primary text-primary-foreground" data-testid={`link-call-attention-${ord.orderNumber}`}>
                            <PhoneCall className="h-4 w-4" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <Panel i={4} title="Найпопулярніші розміри" hint="За кількістю проданих штук">
                  {o.topSizes.length ? (
                    <Bars color="bg-primary" empty="" rows={o.topSizes.map((t) => ({ name: `${fmtM(t.width)}×${fmtM(t.length)} м · ${t.densityGrams} г/м²`, count: t.quantity, extra: <span className="text-muted-foreground">шт · {uah(t.revenue)}</span> }))} />
                  ) : <Empty title="Ще нічого не продано" text="Тут з'явиться рейтинг розмірів після перших замовлень." />}
                </Panel>
                <Panel i={5} title="Статуси замовлень">
                  {totalStatus ? (
                    <>
                      <div className="flex h-4 overflow-hidden rounded-sm">
                        {STATUS_ORDER.map((s) => {
                          const c = o.statusCounts.find((x) => x.status === s)?.count ?? 0;
                          return c ? <div key={s} style={{ width: `${(c / totalStatus) * 100}%`, background: STATUS[s].dot }} title={STATUS[s].label} /> : null;
                        })}
                      </div>
                      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {STATUS_ORDER.map((s) => (
                          <li key={s}>
                            <Link href="/admin/orders" className="flex items-center gap-2 rounded-sm border border-border p-2 text-sm hover:border-secondary" data-testid={`status-count-${s}`}>
                              <i className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS[s].dot }} />
                              <span className="flex-1">{STATUS[s].label}</span>
                              <b className="font-num">{o.statusCounts.find((x) => x.status === s)?.count ?? 0}</b>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : <Empty title="Замовлень поки немає" text="Перше замовлення з'явиться тут разом зі статусом." />}
                </Panel>
              </div>
            </div>
          );
        })()
      )}
    </div>
  );
}
