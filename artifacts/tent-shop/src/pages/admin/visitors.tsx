import { useState } from 'react';
import { Link } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import {
  useGetAdminLive, getGetAdminLiveQueryKey, useListAdminSessions, getListAdminSessionsQueryKey,
  type ListAdminSessionsFilter, type VisitSession,
} from '@workspace/api-client-react';
import { ChevronDown, ShoppingBag, CheckCircle2, Repeat } from 'lucide-react';
import { uah } from '@/lib/cart';
import { Empty, ErrorBox, PageHead, Panel, Skel, ago, dur, fmtDateTime, fmtTime } from '@/components/admin/ui';

const FILTERS: [ListAdminSessionsFilter, string][] = [['all', 'Усі'], ['ordered', 'Замовили'], ['cart', 'Додали в кошик'], ['returning', 'Повернулись']];

function LivePanel() {
  const live = useGetAdminLive({ query: { queryKey: getGetAdminLiveQueryKey(), refetchInterval: 10000 } });
  const list = live.data ?? [];
  return (
    <Panel dark title="Зараз на сайті" hint="Оновлюється кожні 10 секунд" action={<span className="flex items-center gap-2 font-num text-2xl font-bold text-accent"><span className={`live-dot ${list.length ? '' : 'off'}`} />{list.length}</span>}>
      {live.isLoading ? <Skel className="h-20 bg-secondary-foreground/10" /> : live.isError ? (
        <button onClick={() => live.refetch()} className="text-sm underline" data-testid="button-retry-live">Не вдалося оновити — ще раз</button>
      ) : !list.length ? (
        <p className="py-4 text-center text-sm opacity-60">Зараз на сайті нікого. Тут з'являтимуться люди в реальному часі — і що саме вони роздивляються.</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence>
            {list.map((v) => (
              <motion.li key={v.sessionId} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="rounded-sm border border-secondary-foreground/15 p-3" data-testid={`live-${v.sessionId}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-bold"><span className="live-dot" />{v.visitorLabel}</p>
                  <span className="text-[11px] opacity-60">{ago(v.lastSeenAt)}</span>
                </div>
                <p className="mt-1.5 text-sm text-accent">{v.currentLabel}</p>
                <p className="mt-1 text-[11px] opacity-60">{v.source} · {v.device} · {v.pageviews} перегл. · з {fmtTime(v.startedAt)}</p>
                {v.cartAdds > 0 && <p className="mt-1.5 inline-flex items-center gap-1 rounded-sm bg-primary px-1.5 py-0.5 text-[11px] font-bold"><ShoppingBag className="h-3 w-3" /> у кошику: {v.cartAdds}</p>}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Panel>
  );
}

function SessionRow({ s, open, onToggle, i }: { s: VisitSession; open: boolean; onToggle: () => void; i: number }) {
  return (
    <motion.li initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 15) * 0.025 }} className={`rounded-sm border-2 bg-card ${s.orderNumber ? 'border-primary/60' : 'border-border'}`} data-testid={`row-session-${s.sessionId}`}>
      <button onClick={onToggle} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 p-3 text-left" data-testid={`button-toggle-session-${s.sessionId}`}>
        <div className="min-w-[150px] flex-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
            {s.visitorLabel}
            {s.isReturning && <span className="inline-flex items-center gap-1 rounded-sm border border-secondary/30 px-1.5 text-[10.5px]"><Repeat className="h-3 w-3" />{s.visitNumber}-й візит</span>}
            {s.addedToCart && !s.orderNumber && <span className="rounded-sm bg-accent px-1.5 text-[10.5px] text-accent-foreground">кошик</span>}
          </p>
          <p className="text-xs text-muted-foreground">{fmtDateTime(s.startedAt)} · {dur(s.durationSeconds)} · {s.steps.length} кроків</p>
        </div>
        <div className="text-xs text-muted-foreground sm:w-56">
          <p><b className="text-foreground">{s.source}</b>{s.referrerHost ? ` · ${s.referrerHost}` : ''}</p>
          <p>{s.device} · {s.browser} · {s.os}{s.timezone ? ` · ${s.timezone}` : ''}</p>
        </div>
        <ChevronDown className={`h-4 w-4 shrink-0 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {s.orderNumber && (
        <Link href={`/admin/orders?q=${encodeURIComponent(s.orderNumber)}`} className="mx-3 mb-3 flex items-center gap-2 rounded-sm bg-primary/10 px-3 py-2 text-sm font-semibold" data-testid={`link-session-order-${s.orderNumber}`}>
          <CheckCircle2 className="h-4 w-4 text-primary" /> Замовлення №{s.orderNumber} · {s.customerName} · <span className="font-num text-primary">{uah(s.orderTotal ?? 0)}</span>
        </Link>
      )}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <ol className="relative mx-3 mb-3 border-l-2 border-dashed border-input pl-4">
              {s.steps.map((st, k) => (
                <li key={k} className="relative py-1.5">
                  <span className={`absolute -left-[22px] top-2.5 h-2.5 w-2.5 rounded-full border-2 border-card ${st.type === 'add_to_cart' ? 'bg-primary' : st.type === 'phone_click' ? 'bg-accent' : 'bg-secondary'}`} />
                  <p className="text-sm"><span className="font-num mr-2 text-xs text-muted-foreground">{fmtTime(st.at)}</span>{st.label}</p>
                  <p className="font-num text-[11px] text-muted-foreground">{st.path}</p>
                </li>
              ))}
            </ol>
            <p className="px-3 pb-3 text-[11px] text-muted-foreground">Вхід: {s.landingPath}{s.language ? ` · мова ${s.language}` : ''}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export default function AdminVisitors() {
  const [filter, setFilter] = useState<ListAdminSessionsFilter>('all');
  const [open, setOpen] = useState<string | null>(null);
  const params = { limit: 100, filter };
  const sessions = useListAdminSessions(params, { query: { queryKey: getListAdminSessionsQueryKey(params), refetchInterval: 30000 } });
  const list = sessions.data ?? [];

  return (
    <div className="space-y-5">
      <PageHead kicker="Відвідувачі" title="Хто і куди ходив" />
      <LivePanel />
      <div className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4">
        {FILTERS.map(([f, l]) => (
          <button key={f} onClick={() => setFilter(f)} data-testid={`filter-sessions-${f}`} className={`shrink-0 rounded-sm border-2 px-3 py-2 text-xs font-bold ${filter === f ? 'border-secondary bg-secondary text-secondary-foreground' : 'border-border bg-card'}`}>{l}</button>
        ))}
      </div>
      {sessions.isLoading ? (
        <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skel key={i} className="h-16" />)}</div>
      ) : sessions.isError ? (
        <ErrorBox onRetry={() => sessions.refetch()} />
      ) : !list.length ? (
        <Empty title={filter === 'all' ? 'Візитів поки немає' : 'Таких візитів немає'} text="Кожен відвідувач з'явиться тут: звідки прийшов, що дивився, що поклав у кошик. Оновлюється кожні 30 секунд." />
      ) : (
        <ul className="space-y-2">
          {list.map((s, i) => <SessionRow key={s.sessionId} s={s} i={i} open={open === s.sessionId} onToggle={() => setOpen(open === s.sessionId ? null : s.sessionId)} />)}
        </ul>
      )}
    </div>
  );
}
