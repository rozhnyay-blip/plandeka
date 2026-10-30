import { useEffect } from 'react';
import { PhoneCall } from 'lucide-react';
import { setPageMeta } from '@/lib/seo';

export const DELIVERY_PATH = '/dostavka-i-oplata';

const SECTIONS: [string, string[]][] = [
  ['Доставка по Україні', [
    'Відправляємо замовлення Новою Поштою у відділення або поштомат по Україні.',
    'Після підтвердження замовлення зазвичай передаємо його перевізнику протягом 1 робочого дня. Якщо замовлення підтверджене до 14:00, намагаємося відправити того ж дня.',
    'Строк перевезення залежить від населеного пункту та графіка Нової Пошти. Орієнтовний строк — 1–3 дні; точний прогноз перевізник показує під час оформлення відправлення.',
  ]],
  ['Вартість доставки', [
    'Доставка оплачується окремо за чинним тарифом Нової Пошти — при отриманні відправлення.',
    'Суму визначає перевізник за фактичною або об’ємною вагою, габаритами пакунка та напрямком. Для негабаритних відправлень можуть застосовуватися додаткові тарифи.',
    'Вартість доставки не включена в ціну тенту на сайті. Остаточну суму можна побачити у застосунку Нової Пошти або уточнити у відділенні.',
  ]],
  ['Оплата замовлення', [
    'Накладений платіж: оплата товару при отриманні у відділенні Нової Пошти. Перевізник може окремо стягувати плату за переказ коштів.',
    'Передоплата за реквізитами: після підтвердження замовлення надішлемо платіжні реквізити. Не переказуйте кошти до підтвердження замовлення.',
    'Доставка оплачується перевізнику окремо від вартості товару.',
  ]],
  ['Підтвердження замовлення', [
    'Після оформлення ми телефонуємо, щоб підтвердити товар, розмір, спосіб оплати й відділення або поштомат.',
    'Замовлення передаємо у доставку після підтвердження з покупцем.',
  ]],
];

export default function DeliveryPaymentPage() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setPageMeta({
      title: 'Доставка й оплата тентів по Україні | PLANDEKA',
      description: 'Доставка тентів PLANDEKA Новою Поштою по Україні. Оплата при отриманні або після підтвердження замовлення. Умови та тарифи.',
      path: DELIVERY_PATH,
    });
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <p className="font-num text-sm font-bold text-primary">ДОСТАВКА Й ОПЛАТА</p>
      <h1 className="font-display mt-2 text-4xl font-black sm:text-5xl" data-testid="text-delivery-title">Як отримати й оплатити тент</h1>
      <p className="mt-4 text-muted-foreground">Замовлення тентів PLANDEKA з доставкою Новою Поштою по Україні.</p>

      <div className="mt-10 space-y-8">
        {SECTIONS.map(([title, items], i) => (
          <section key={title} className="grid gap-3 sm:grid-cols-[3rem_1fr]">
            <span className="font-num text-3xl font-bold text-primary/40">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <h2 className="font-display text-xl font-black">{title}</h2>
              <ul className="mt-2 space-y-2 text-muted-foreground">
                {items.map((text) => <li key={text} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{text}</li>)}
              </ul>
            </div>
          </section>
        ))}
      </div>

      <div className="mt-10 rounded-sm border-2 border-border bg-card p-5">
        <h2 className="font-display text-xl font-black">Потрібна допомога із замовленням?</h2>
        <p className="mt-2 text-sm text-muted-foreground">Зателефонуйте — підтвердимо замовлення та відповімо на запитання про доставку й оплату.</p>
        <a href="tel:+380966076787" data-testid="link-delivery-phone"
          className="mt-4 inline-flex items-center gap-2 rounded-sm bg-secondary px-5 py-3 font-bold text-secondary-foreground transition hover:brightness-110">
          <PhoneCall className="h-4 w-4" /> 096 607 67 87
        </a>
        <p className="mt-3 text-sm">Електронна пошта: <a href="mailto:plandeka.shop@gmail.com" className="font-bold underline underline-offset-2" data-testid="link-delivery-email">plandeka.shop@gmail.com</a></p>
      </div>
    </div>
  );
}
