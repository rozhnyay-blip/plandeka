import { useState } from 'react';
import { motion } from 'framer-motion';
import { useGetAdminAnalytics, getGetAdminAnalyticsQueryKey } from '@workspace/api-client-react';
import { uah, fmtM } from '@/lib/cart';
import { DailyChart } from '@/components/admin/daily-chart';
import { Bars, Empty, ErrorBox, Kpi, PageHead, Panel, PeriodSwitch, Skel, dur, num, pct } from '@/components/admin/ui';

const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

export default function AdminAnalytics() {
  const [days, setDays] = useState(30);
  const params = { days };
  const a = useGetAdminAnalytics(params, { query: { queryKey: getGetAdminAnalyticsQueryKey(params), refetchInterval: 60000 } });

  return (
    <div>
      <PageHead kicker="Аналітика" title="Відвідувачі">
        <PeriodSwitch value={days} onChange={setDays} />
      </PageHead>
      {a.isLoading ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skel key={i} className="h-24" />)}</div>
      ) : a.isError || !a.data ? (
        <ErrorBox onRetry={() => a.refetch()} />
      ) : (
        (() => {
          const d = a.data;
          const maxH = Math.max(1, ...d.hours.map((h) => h.visitors));
          const maxW = Math.max(1, ...d.weekdays.map((w) => w.visitors));
          const top = d.funnel[0]?.sessions || 0;
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Kpi i={0} tone="dark" testId="kpi-a-visitors" label="Відвідувачі" value={d.visitors} format={num} sub={`${num(d.newVisitors)} нових · ${num(d.returningVisitors)} повернулись`} />
                <Kpi i={1} testId="kpi-a-sessions" label="Візити" value={d.sessions} format={num} sub={`${num(d.pageviews)} переглядів`} />
                <Kpi i={2} testId="kpi-a-duration" label="Середній візит" value={d.avgSessionSeconds} format={dur} />
                <Kpi i={3} testId="kpi-a-bounce" label="Пішли одразу" value={d.bounceRate} format={pct} sub="візит з однієї дії" />
                <Kpi i={4} tone="primary" testId="kpi-a-phone" label="Дзвінки з сайту" value={d.phoneClicks} format={num} />
                <Kpi i={5} tone="accent" testId="kpi-a-live" label="Зараз на сайті" value={d.liveNow} format={num} />
              </div>

              <Panel i={1} title="Відвідувачі по днях" hint="Виручка, замовлення і відвідувачі">
                <DailyChart data={d.daily} />
              </Panel>

              <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
                <Panel i={2} title="Воронка" hint="Скільки візитів дійшло до кожного кроку">
                  {!top ? <Empty title="Воронка порожня" text="Щойно з'являться перші відвідувачі, тут буде видно, де вони відпадають." /> : (
                    <ol className="space-y-2">
                      {d.funnel.map((f, i) => {
                        const prev = i ? d.funnel[i - 1].sessions : f.sessions;
                        const drop = prev ? 100 - (f.sessions / prev) * 100 : 0;
                        return (
                          <li key={f.key} data-testid={`funnel-${f.key}`}>
                            <div className="flex items-baseline justify-between text-sm">
                              <span className="font-semibold"><span className="font-num mr-2 text-muted-foreground">{i + 1}</span>{f.label}</span>
                              <span className="font-num text-xs"><b>{num(f.sessions)}</b>{i > 0 && <span className="ml-2 text-destructive">−{drop.toLocaleString('uk-UA', { maximumFractionDigits: 0 })}%</span>}</span>
                            </div>
                            <div className="mt-1 h-6 overflow-hidden rounded-sm bg-muted">
                              <motion.div className="h-full origin-left bg-primary" style={{ opacity: 1 - i * 0.12 }} initial={{ scaleX: 0 }} animate={{ scaleX: f.sessions / top }} transition={{ delay: i * 0.08, duration: 0.6 }} />
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </Panel>
                <Panel i={3} title="Звідки приходять">
                  {!d.sources.length ? <Empty title="Джерел ще немає" text="Google, Instagram, OLX чи прямі заходи — все буде тут." /> : (
                    <table className="w-full text-sm">
                      <thead><tr className="text-left text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground"><th className="pb-2">Джерело</th><th className="pb-2 text-right">Відвід.</th><th className="pb-2 text-right">Замовл.</th><th className="pb-2 text-right">Виручка</th></tr></thead>
                      <tbody>
                        {d.sources.map((s) => (
                          <tr key={s.source} className="border-t border-border" data-testid={`row-source-${s.source}`}>
                            <td className="py-2 font-semibold">{s.source}</td>
                            <td className="font-num py-2 text-right">{num(s.visitors)}</td>
                            <td className="font-num py-2 text-right">{num(s.orders)}</td>
                            <td className="font-num py-2 text-right font-bold text-primary">{uah(s.revenue)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </Panel>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <Panel i={4} title="Пристрої"><Bars rows={d.devices} empty="Немає даних" /></Panel>
                <Panel i={5} title="Браузери"><Bars rows={d.browsers} empty="Немає даних" /></Panel>
                <Panel i={6} title="Сторінки входу"><Bars rows={d.landingPages} color="bg-primary" empty="Немає даних" /></Panel>
              </div>

              <Panel i={7} title="Інтерес до розмірів" hint="Обрали → додали в кошик → замовили">
                {!d.sizeInterest.length ? <Empty title="Ще ніхто не обирав" text="Побачите, які розміри розглядають найчастіше — і які не купують." /> : (
                  <div className="-mx-4 overflow-x-auto">
                    <table className="w-full min-w-[420px] text-sm">
                      <thead><tr className="text-left text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground"><th className="px-4 pb-2">Розмір</th><th className="pb-2 text-right">Обрали</th><th className="pb-2 text-right">У кошик</th><th className="px-4 pb-2 text-right">Замовили</th></tr></thead>
                      <tbody>
                        {d.sizeInterest.map((s) => (
                          <tr key={s.sizeId} className="border-t border-border">
                            <td className="px-4 py-2 font-display font-bold">{fmtM(s.width)}×{fmtM(s.length)} м</td>
                            <td className="font-num py-2 text-right">{num(s.selects)}</td>
                            <td className="font-num py-2 text-right">{num(s.addsToCart)}</td>
                            <td className="font-num px-4 py-2 text-right font-bold text-primary">{num(s.ordered)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>

              <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
                <Panel i={8} title="Години активності" hint="За київським часом">
                  <div className="flex h-36 items-end gap-[3px]">
                    {Array.from({ length: 24 }, (_, h) => {
                      const v = d.hours.find((x) => x.hour === h)?.visitors ?? 0;
                      return (
                        <div key={h} className="group relative flex h-full flex-1 flex-col justify-end" title={`${h}:00 — ${v}`}>
                          <motion.div className="origin-bottom rounded-t-[2px] bg-secondary group-hover:bg-primary" style={{ height: `${Math.max(2, (v / maxH) * 100)}%` }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: h * 0.015 }} />
                        </div>
                      );
                    })}
                  </div>
                  <div className="font-num mt-1 flex justify-between text-[10px] text-muted-foreground"><span>0</span><span>6</span><span>12</span><span>18</span><span>23</span></div>
                </Panel>
                <Panel i={9} title="Дні тижня">
                  <div className="space-y-1.5">
                    {WD.map((name, i) => {
                      const v = d.weekdays.find((w) => w.weekday === i + 1)?.visitors ?? 0;
                      return (
                        <div key={name} className="flex items-center gap-2 text-xs">
                          <span className={`w-6 font-bold ${i > 4 ? 'text-primary' : ''}`}>{name}</span>
                          <div className="h-3 flex-1 overflow-hidden rounded-sm bg-muted">
                            <motion.div className="h-full origin-left bg-secondary" initial={{ scaleX: 0 }} animate={{ scaleX: v / maxW }} transition={{ delay: i * 0.04 }} />
                          </div>
                          <span className="font-num w-8 text-right">{v}</span>
                        </div>
                      );
                    })}
                  </div>
                </Panel>
              </div>
            </div>
          );
        })()
      )}
    </div>
  );
}
