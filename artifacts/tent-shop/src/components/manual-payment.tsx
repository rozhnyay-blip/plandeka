import { useGetPaymentDetails, getGetPaymentDetailsQueryKey, type Order } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { uah } from '@/lib/cart';

export function ManualPayment({ order }: { order: Order }) {
  const { toast } = useToast();
  const details = useGetPaymentDetails({ query: {
    queryKey: getGetPaymentDetailsQueryKey(), enabled: order.paymentMethod === 'prepay' && order.status !== 'cancelled' && !order.paidAt,
    refetchInterval: 30000,
  } });
  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); toast({ title: 'Скопійовано' }); }
    catch { toast({ title: 'Не вдалося скопіювати. Виділіть текст і скопіюйте вручну.', variant: 'destructive' }); }
  };
  if (order.status === 'cancelled') return (
    <section className="mt-6 rounded-sm border-2 border-border bg-card p-5">
      <h2 className="font-bold">Замовлення скасовано — не переказуйте оплату</h2>
      {order.paidAt && <p className="mt-2 text-sm">Оплату раніше підтверджено. Щодо повернення коштів зателефонуйте: <a href="tel:+380966076787" className="underline">096 607 67 87</a>.</p>}
    </section>
  );
  if (order.paidAt) return (
    <section className="mt-6 rounded-sm border-2 border-green-700 bg-green-700/5 p-5" data-testid="payment-confirmed">
      <h2 className="font-display font-bold">Оплачено · {uah(order.total)}</h2>
      <p className="mt-2 text-sm">Власник підтвердив отримання повної оплати {new Date(order.paidAt).toLocaleString('uk-UA', { dateStyle: 'medium', timeStyle: 'short' })}. Повторно платити не потрібно.</p>
    </section>
  );
  if (order.paymentMethod !== 'prepay') return null;
  return (
    <section className="mt-6 rounded-sm border-2 border-primary bg-card p-5" data-testid="manual-payment">
      <h2 className="font-display text-lg font-black">Передоплата за реквізитами</h2>
      {details.isLoading ? <p className="mt-3" role="status">Завантажуємо реквізити…</p>
        : details.isError ? <div role="alert" className="mt-3 text-sm">Не вдалося завантажити реквізити. <button onClick={() => details.refetch()} className="underline">Спробувати ще</button> або зателефонуйте <a href="tel:+380966076787" className="underline">096 607 67 87</a>.</div>
        : !details.data?.enabled ? <p className="mt-3 text-sm">Реквізити надішлемо після підтвердження замовлення. Питання щодо оплати: <a href="tel:+380966076787" className="underline">096 607 67 87</a>.</p>
        : (
          <>
            <p className="mt-2 text-sm text-muted-foreground">Переказ у вашому банківському застосунку. Сайт не списує кошти автоматично.</p>
            <dl className="mt-4 space-y-3 text-sm">
              <div><dt className="text-muted-foreground">Отримувач</dt><dd className="font-bold">{details.data.recipient}</dd></div>
              {details.data.bank && <div><dt className="text-muted-foreground">Банк</dt><dd>{details.data.bank}</dd></div>}
              <div><dt className="text-muted-foreground">{details.data.account.startsWith('UA') ? 'IBAN' : 'Номер картки'}</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-num break-all text-lg font-bold" data-testid="text-payment-account">{details.data.account}</span>
                  <button onClick={() => copy(details.data!.account)} className="rounded-sm border border-input px-3 py-2 text-xs font-bold" data-testid="button-copy-account">Копіювати</button>
                </dd>
              </div>
              <div><dt className="text-muted-foreground">Сума переказу</dt>
                <dd className="flex flex-wrap items-center gap-2"><span className="font-num text-xl font-bold">{uah(order.total)}</span>
                  <button onClick={() => copy(order.total.toFixed(2))} className="rounded-sm border border-input px-3 py-2 text-xs font-bold">Копіювати суму</button>
                </dd>
              </div>
              <div><dt className="text-muted-foreground">Номер замовлення для зв’язку з продавцем</dt>
                <dd className="flex flex-wrap items-center gap-2"><span className="font-num font-bold">{order.orderNumber}</span>
                  <button onClick={() => copy(order.orderNumber)} className="rounded-sm border border-input px-3 py-2 text-xs font-bold">Копіювати номер</button>
                </dd>
              </div>
            </dl>
            {details.data.instructions && <p className="mt-4 whitespace-pre-wrap text-sm">{details.data.instructions}</p>}
            <p className="mt-4 text-sm font-semibold">Очікуємо підтвердження оплати продавцем. Якщо вже переказали кошти, не платіть повторно — дочекайтеся перевірки.</p>
            <p className="mt-2 text-xs text-muted-foreground">Збережіть посилання на цю сторінку: тут з’явиться підтвердження оплати.</p>
          </>
        )}
    </section>
  );
}
