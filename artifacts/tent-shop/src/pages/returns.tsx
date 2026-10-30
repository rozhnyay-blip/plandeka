import { useEffect } from 'react';
import { PhoneCall } from 'lucide-react';
import { setPageMeta } from '@/lib/seo';

export const RETURNS_PATH = '/povernennya';

const SECTIONS: [string, string[]][] = [
  ['Повернення протягом 14 днів', [
    'Тент належної якості можна повернути протягом 14 днів з дня отримання — без пояснення причин.',
    'Тент має бути невикористаний, чистий, без пошкоджень, складений, з етикеткою, якщо вона була.',
  ]],
  ['Якщо тент з браком', [
    'Якщо тент пошкоджений, з дефектом або розмір виходить за допуск виробника ±5% — ми замінимо його або повернемо гроші.',
    'Доставку бракованого тенту в обидва боки оплачуємо ми.',
  ]],
  ['Обмін', [
    'Можна попросити обміняти невикористаний тент на інший доступний розмір протягом 14 днів після отримання.',
    'Перед обміном зателефонуйте нам, щоб перевірити наявність потрібного розміру та узгодити відправлення.',
    'Вартість доставки при обміні товару належної якості оплачує покупець за тарифами Нової Пошти.',
  ]],
  ['Як повернути', [
    'Зателефонуйте нам: 096 607 67 87 — скажіть номер замовлення і причину.',
    'Ми дамо адресу відділення Нової Пошти, куди відправити тент.',
    'Доставку тенту належної якості назад оплачує покупець за тарифами Нової Пошти.',
  ]],
  ['Повернення грошей', [
    'Гроші повертаємо на вашу банківську картку не пізніше 14 днів після того, як отримаємо тент назад.',
  ]],
];

export default function ReturnsPage() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setPageMeta({
      title: 'Повернення і обмін тентів | PLANDEKA',
      description: 'Умови повернення тентів PLANDEKA: 14 днів на повернення, заміна або гроші за брак, доставка Новою Поштою по Україні.',
      path: RETURNS_PATH,
    });
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <p className="font-num text-sm font-bold text-primary">ПОВЕРНЕННЯ І ОБМІН</p>
      <h1 className="font-display mt-2 text-4xl font-black sm:text-5xl" data-testid="text-returns-title">Не підійшов тент — повернемо</h1>
      <p className="mt-4 text-muted-foreground">Умови для покупців тентів PLANDEKA по всій Україні.</p>

      <div className="mt-10 space-y-8">
        {SECTIONS.map(([title, items], i) => (
          <section key={title} className="grid gap-3 sm:grid-cols-[3rem_1fr]">
            <span className="font-num text-3xl font-bold text-primary/40">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <h2 className="font-display text-xl font-black">{title}</h2>
              <ul className="mt-2 space-y-2 text-muted-foreground">
                {items.map((t) => <li key={t} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{t}</li>)}
              </ul>
            </div>
          </section>
        ))}
      </div>

      <a href="tel:+380966076787" data-testid="link-returns-phone"
        className="mt-12 inline-flex items-center gap-2 rounded-sm bg-secondary px-6 py-4 font-bold text-secondary-foreground transition hover:brightness-110">
        <PhoneCall className="h-4 w-4" /> 096 607 67 87
      </a>
      <p className="mt-3 text-sm text-muted-foreground">Електронна пошта: <a href="mailto:plandeka.shop@gmail.com" className="font-bold text-foreground underline underline-offset-2" data-testid="link-returns-email">plandeka.shop@gmail.com</a></p>
    </div>
  );
}
