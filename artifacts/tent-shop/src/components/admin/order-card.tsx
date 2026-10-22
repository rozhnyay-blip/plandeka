import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import {
  useUpdateAdminOrder, getListAdminOrdersQueryKey, getGetAdminOverviewQueryKey, getGetAdminInventoryQueryKey, getGetOrderQueryKey,
  type AdminOrder, type AdminOrderUpdateStatus,
} from '@workspace/api-client-react';
import { ChevronDown, Copy, Check, PhoneCall, MapPin, Repeat, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { uah, fmtM } from '@/lib/cart';
import { STATUS, STATUS_ORDER, StatusPill, fmtDateTime } from './ui';

export function useRefreshAdmin() {
  const qc = useQueryClient();
  return () =>
    [getListAdminOrdersQueryKey(), getGetAdminOverviewQueryKey(), getGetAdminInventoryQueryKey()].forEach((k) =>
      qc.invalidateQueries({ queryKey: k }),
    );
}

export function OrderCard({ order, open, onToggle, i }: { order: AdminOrder; open: boolean; onToggle: () => void; i: number }) {
  const { toast } = useToast();
  const refresh = useRefreshAdmin();
  const upd = useUpdateAdminOrder();
  const qc = useQueryClient();
  const [note, setNote] = useState(order.ownerNote ?? '');
  const [copied, setCopied] = useState(false);
  const noteDirty = note !== (order.ownerNote ?? '');
  const units = order.items.reduce((a, it) => a + it.quantity, 0);

  const setStatus = (s: AdminOrderUpdateStatus) => {
    if (s === order.status) return;
    upd.mutate(
      { orderNumber: order.orderNumber, data: { status: s } },
      {
        onSuccess: () => { toast({ title: `№${order.orderNumber} — ${STATUS[s].label.toLowerCase()}` }); refresh(); },
        onError: () => toast({ title: 'Не вдалося змінити статус', variant: 'destructive' }),
      },
    );
  };
  const saveNote = () =>
    upd.mutate(
      { orderNumber: order.orderNumber, data: { ownerNote: note.trim() || null } },
      {
        onSuccess: () => { toast({ title: 'Нотатку збережено' }); refresh(); },
        onError: () => toast({ title: 'Нотатка не збереглась', variant: 'destructive' }),
      },
    );
  const setPaid = () => {
    const isPaid = !order.paidAt;
    const message = isPaid
      ? `Підтверджуєте, що перевірили у банку отримання повної суми ${uah(order.total)} за ${order.orderNumber}?`
      : 'Зняти позначку «Оплачено»? Це лише зміна запису на сайті — кошти покупцеві не повертаються автоматично.';
    if (!window.confirm(message)) return;
    upd.mutate({ orderNumber: order.orderNumber, data: { isPaid } }, {
      onSuccess: () => {
        refresh();
        void qc.invalidateQueries({ queryKey: getGetOrderQueryKey(order.orderNumber) });
        toast({ title: isPaid ? 'Оплату підтверджено' : 'Позначку оплати знято' });
      },
      onError: () => toast({ title: 'Не вдалося змінити позначку оплати', variant: 'destructive' }),
    });
  };
  const copy = async () => {
    const t = `${order.customerName}\n${order.phone}\n${order.city}\n${order.novaPoshtaBranch}\n${order.paymentMethod === 'cod' ? 'Накладений платіж' : 'Передоплата'} · ${uah(order.total)}`;
    try {
      await navigator.clipboard.writeText(t);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast({ title: 'Не вдалося скопіювати', variant: 'destructive' });
    }
  };

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(i, 12) * 0.03 }}
      className={`overflow-hidden rounded-sm border-2 bg-card transition-colors ${open ? 'border-secondary' : order.status === 'new' ? 'border-primary/60' : 'border-border'}`}
      data-testid={`card-order-${order.orderNumber}`}
    >
      <button onClick={onToggle} className="flex w-full items-center gap-3 p-3.5 text-left sm:gap-4" data-testid={`button-toggle-order-${order.orderNumber}`}>
        <span className="h-10 w-1 shrink-0 rounded-full" style={{ background: STATUS[order.status]?.dot }} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-num text-sm font-bold">№{order.orderNumber}</span>
            <StatusPill status={order.status} />
            <span className={`rounded-sm px-1.5 py-0.5 text-[10.5px] font-bold ${order.paidAt ? 'bg-green-700/10 text-green-800' : 'bg-muted text-muted-foreground'}`}
              data-testid={`badge-payment-${order.orderNumber}`}>{order.paidAt ? 'Оплачено' : 'Не оплачено'}</span>
            {order.customerOrdersCount > 1 && (
              <span className="inline-flex items-center gap-1 rounded-sm border border-secondary/30 px-1.5 py-0.5 text-[10.5px] font-bold" data-testid={`badge-repeat-${order.orderNumber}`}>
                <Repeat className="h-3 w-3" /> {order.customerOrdersCount}-е замовлення
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-sm font-semibold">{order.customerName} <span className="font-normal text-muted-foreground">· {order.city}</span></p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-num font-bold text-primary">{uah(order.total)}</p>
          <p className="text-[11px] text-muted-foreground">{units} шт · {fmtDateTime(order.createdAt)}</p>
        </div>
        <ChevronDown className={`h-4 w-4 shrink-0 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
            <div className="grid gap-4 border-t-2 border-dashed border-border p-4 lg:grid-cols-[1fr_1fr]">
              <div className="space-y-4">
                <div className="weave rounded-sm border border-border bg-background p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">Доставка</p>
                    <button onClick={copy} data-testid={`button-copy-${order.orderNumber}`} className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                      {copied ? <><Check className="h-3.5 w-3.5" /> Скопійовано</> : <><Copy className="h-3.5 w-3.5" /> Копіювати</>}
                    </button>
                  </div>
                  <p className="mt-1 font-bold">{order.customerName}</p>
                  <a href={`tel:${order.phone.replace(/[^\d+]/g, '')}`} data-testid={`link-call-${order.orderNumber}`} className="mt-2 inline-flex items-center gap-2 rounded-sm bg-primary px-3 py-2 font-num text-sm font-bold text-primary-foreground">
                    <PhoneCall className="h-4 w-4" /> {order.phone}
                  </a>
                  <p className="mt-2 flex items-start gap-1.5 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {order.city}, {order.novaPoshtaBranch}</p>
                  <p className="mt-1 text-sm">{order.paymentMethod === 'cod' ? 'Накладений платіж' : 'Передоплата за реквізитами'}</p>
                  <p className="mt-2 text-sm font-bold">{order.paidAt ? `Оплачено · ${fmtDateTime(order.paidAt)}` : 'Оплату не підтверджено'}</p>
                  <button type="button" onClick={setPaid} disabled={upd.isPending || (order.status === 'cancelled' && !order.paidAt)}
                    data-testid={`button-payment-${order.orderNumber}`}
                    className="mt-2 rounded-sm border-2 border-input px-3 py-2 text-xs font-bold disabled:opacity-40">
                    {order.paidAt ? 'Зняти позначку оплати' : 'Позначити «Оплачено»'}
                  </button>
                  <p className="mt-2 text-xs text-muted-foreground">Тільки після перевірки повної суми в банку. Статус доставки не зміниться.</p>
                  {order.status === 'cancelled' && order.paidAt && <p className="mt-2 text-xs font-bold text-destructive">Замовлення скасоване, але оплачене. Перевірте повернення коштів — сайт його не виконує.</p>}
                  <p className="mt-1 text-xs text-muted-foreground">Джерело: {order.source ?? 'невідомо'}</p>
                </div>
                {order.comment && (
                  <div className="rounded-sm border-l-4 border-accent bg-accent/15 p-3 text-sm">
                    <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em]">Коментар покупця</p>
                    <p className="mt-1">{order.comment}</p>
                  </div>
                )}
                <ul className="divide-y divide-border rounded-sm border border-border">
                  {order.items.map((it, k) => (
                    <li key={k} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                      <span><b className="font-display">{fmtM(it.width)}×{fmtM(it.length)} м</b> <span className="text-muted-foreground">· {it.densityGrams} г/м² · {it.quantity} шт</span></span>
                      <span className="font-num font-bold">{uah(it.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-4">
                <div>
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">Статус</p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {STATUS_ORDER.map((s) => (
                      <button
                        key={s}
                        disabled={upd.isPending}
                        onClick={() => setStatus(s)}
                        data-testid={`button-status-${s}-${order.orderNumber}`}
                        className={`rounded-sm border-2 px-2 py-2 text-xs font-bold transition active:scale-95 disabled:opacity-60 ${order.status === s ? `${STATUS[s].cls} border-transparent` : 'border-border hover:border-secondary'}`}
                      >
                        {STATUS[s].label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">Моя нотатка (бачу лише я)</p>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={2000}
                    rows={3}
                    placeholder="Напр. ТТН 2045..., домовились на п'ятницю"
                    data-testid={`input-note-${order.orderNumber}`}
                    className="mt-2 w-full rounded-sm border-2 border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                  <button
                    onClick={saveNote}
                    disabled={!noteDirty || upd.isPending}
                    data-testid={`button-save-note-${order.orderNumber}`}
                    className="mt-1 inline-flex items-center gap-1.5 rounded-sm bg-secondary px-3 py-2 text-xs font-bold text-secondary-foreground disabled:opacity-40"
                  >
                    <Save className="h-3.5 w-3.5" /> Зберегти нотатку
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground">Оновлено: {fmtDateTime(order.updatedAt)}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
