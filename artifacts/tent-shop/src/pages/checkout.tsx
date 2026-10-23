import { useEffect, useRef, useState } from 'react';
import { track, getSessionId } from '@/lib/analytics';
import { Link, useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Minus, Plus, Trash2, ArrowLeft } from 'lucide-react';
import { useGetCatalog, useCreateOrder } from '@workspace/api-client-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart, uah, fmtM } from '@/lib/cart';
import { DeliveryFields } from '@/components/delivery-fields';

const schema = z.object({
  customerName: z.string().trim().min(2, "Вкажіть ім'я"),
  phone: z.string().trim().refine((v) => v.replace(/\D/g, '').length >= 10, 'Телефон — щонайменше 10 цифр'),
  city: z.string().trim().min(2, 'Вкажіть місто'),
  novaPoshtaBranch: z.string().trim().min(1, 'Вкажіть відділення або поштомат'),
  paymentMethod: z.enum(['cod', 'prepay']),
  comment: z.string().optional(),
});
type F = z.infer<typeof schema>;

export default function Checkout() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  const [, navigate] = useLocation();
  const catalog = useGetCatalog();
  const cart = useCart();
  const create = useCreateOrder();
  const [serverError, setServerError] = useState<string | null>(null);
  const [deliveryReady, setDeliveryReady] = useState(false);
  const form = useForm<F>({
    resolver: zodResolver(schema),
    defaultValues: { customerName: '', phone: '+380', city: '', novaPoshtaBranch: '', paymentMethod: 'cod', comment: '' },
  });
  const pm = form.watch('paymentMethod');
  const started = useRef(false);
  const startCheckout = () => {
    if (started.current) return;
    started.current = true;
    track('checkout_start');
  };

  const sizes = catalog.data?.sizes ?? [];
  const lines = cart.items.map((it) => {
    const s = sizes.find((x) => x.id === it.sizeId);
    const price = s?.prices.find((p) => p.densityGrams === it.densityGrams)?.price ?? 0;
    return { ...it, s, price, total: price * it.quantity };
  });
  const total = lines.reduce((a, l) => a + l.total, 0);

  const submit = (v: F) => {
    if (!deliveryReady) {
      form.setError('novaPoshtaBranch', { message: 'Оберіть місто та відділення зі списку Нової пошти.' });
      return;
    }
    setServerError(null);
    create.mutate(
      { data: { ...v, comment: v.comment || undefined, items: cart.items, sessionId: getSessionId() } },
      {
        onSuccess: (order) => {
          cart.clear();
          navigate(`/order/${order.orderNumber}`);
        },
        onError: (e: unknown) => {
          const msg = (e as { data?: { error?: string } })?.data?.error;
          setServerError(msg || 'Не вдалося оформити замовлення. Спробуйте ще раз.');
        },
      },
    );
  };

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="weave mx-auto grid h-32 w-44 place-items-center rounded-sm border-2 border-dashed border-input">
          <span className="eyelet" />
        </div>
        <h1 className="font-display mt-8 text-3xl font-black">Кошик порожній</h1>
        <p className="mt-2 text-muted-foreground">Оберіть розмір тента — і повертайтесь сюди.</p>
        <Link href="/" data-testid="link-back-catalog" className="mt-6 inline-flex rounded-sm bg-primary px-6 py-4 font-bold text-primary-foreground">До каталогу</Link>
      </div>
    );
  }

  const field = 'mt-1.5 w-full rounded-sm border-2 border-input bg-card px-3.5 py-3 text-base outline-none transition focus:border-primary';
  const err = (k: keyof F) => form.formState.errors[k]?.message && <p className="mt-1 text-sm font-semibold text-destructive">{form.formState.errors[k]?.message}</p>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground" data-testid="link-back">
        <ArrowLeft className="h-4 w-4" /> Продовжити покупки
      </Link>
      <h1 className="font-display mt-4 text-3xl font-black sm:text-5xl">Оформлення</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
        <form onSubmit={form.handleSubmit(submit)} className="order-1 space-y-5" noValidate onFocusCapture={startCheckout} onChangeCapture={startCheckout}>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-bold">Ім'я та прізвище
              <input {...form.register('customerName')} className={field} autoComplete="name" data-testid="input-name" />
              {err('customerName')}
            </label>
            <label className="block text-sm font-bold">Телефон
              <input {...form.register('phone')} className={`${field} font-num`} type="tel" inputMode="tel" autoComplete="tel" data-testid="input-phone" />
              {err('phone')}
            </label>
            <DeliveryFields city={form.watch('city')} branch={form.watch('novaPoshtaBranch')}
              cityError={form.formState.errors.city?.message} branchError={form.formState.errors.novaPoshtaBranch?.message}
              onChange={(city, branch, ready) => {
                form.setValue('city', city, { shouldDirty: true });
                form.setValue('novaPoshtaBranch', branch, { shouldDirty: true });
                form.clearErrors(['city', 'novaPoshtaBranch']);
                setDeliveryReady(ready);
              }} />
          </div>
          <fieldset>
            <legend className="text-sm font-bold">Спосіб оплати</legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {([['cod', 'Накладений платіж', 'Оплата на Новій Пошті при отриманні'], ['prepay', 'Передоплата за реквізитами', 'Реквізити — на сторінці після замовлення; якщо ще не додані, надішлемо після підтвердження']] as const).map(([v, t, s]) => (
                <button type="button" key={v} data-testid={`button-payment-${v}`} onClick={() => form.setValue('paymentMethod', v)}
                  className={`rounded-sm border-2 p-4 text-left transition ${pm === v ? 'border-secondary bg-secondary text-secondary-foreground' : 'border-input bg-card hover:border-secondary/50'}`}>
                  <p className="font-bold">{t}</p>
                  <p className="mt-1 text-sm opacity-70">{s}</p>
                </button>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm font-bold">Коментар <span className="font-normal text-muted-foreground">(необов'язково)</span>
            <textarea {...form.register('comment')} rows={3} className={field} data-testid="input-comment" />
          </label>
          {serverError && <div className="rounded-sm border-2 border-destructive bg-destructive/10 p-4 font-semibold text-destructive" data-testid="text-order-error">{serverError}</div>}
          <button type="submit" disabled={create.isPending || catalog.isLoading} data-testid="button-submit-order"
            className="w-full rounded-sm bg-primary py-5 font-display text-lg font-black text-primary-foreground transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60">
            {create.isPending ? 'Надсилаємо…' : `Замовити · ${uah(total)}`}
          </button>
          <p className="text-center text-sm text-muted-foreground">Після замовлення ми зателефонуємо для підтвердження.</p>
        </form>

        <aside className="order-2 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-sm border-2 border-secondary bg-card">
            <p className="bg-secondary px-5 py-3 text-xs font-bold uppercase tracking-widest text-secondary-foreground">Кошик · {cart.count} шт</p>
            <ul className="divide-y divide-border">
              {catalog.isLoading ? <li className="p-5"><Skeleton className="h-16" /></li> : lines.map((l) => (
                <li key={`${l.sizeId}-${l.densityGrams}`} className="flex items-center gap-3 p-4" data-testid={`row-cart-${l.sizeId}-${l.densityGrams}`}>
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-bold">{l.s ? `${fmtM(l.s.width)}×${fmtM(l.s.length)} м` : 'Розмір недоступний'}</p>
                    <p className="text-xs text-muted-foreground">{l.densityGrams} г/м² · {uah(l.price)}</p>
                    <div className="mt-2 inline-flex items-center rounded-sm border border-input">
                      <button type="button" aria-label="Менше" data-testid={`button-dec-${l.sizeId}-${l.densityGrams}`} onClick={() => cart.setQty(l.sizeId, l.densityGrams, l.quantity - 1)} className="p-1.5 hover:bg-muted"><Minus className="h-3.5 w-3.5" /></button>
                      <span className="font-num w-8 text-center text-sm font-bold">{l.quantity}</span>
                      <button type="button" aria-label="Більше" data-testid={`button-inc-${l.sizeId}-${l.densityGrams}`} onClick={() => cart.setQty(l.sizeId, l.densityGrams, l.quantity + 1)} className="p-1.5 hover:bg-muted"><Plus className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-num font-bold">{uah(l.total)}</p>
                    <button type="button" aria-label="Видалити" data-testid={`button-remove-${l.sizeId}-${l.densityGrams}`} onClick={() => { cart.remove(l.sizeId, l.densityGrams); track('remove_from_cart', { sizeId: l.sizeId, densityGrams: l.densityGrams }); }} className="mt-2 p-1 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex items-baseline justify-between border-t-2 border-dashed border-border px-5 py-4">
              <span className="font-bold">Разом</span>
              <span className="font-num text-2xl font-bold text-primary" data-testid="text-cart-total">{uah(total)}</span>
            </div>
            <p className="px-5 pb-4 text-xs text-muted-foreground">Доставка Новою Поштою — за тарифами перевізника.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
