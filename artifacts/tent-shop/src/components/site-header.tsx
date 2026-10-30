import { Link } from 'wouter';
import { PhoneCall, ShoppingBag } from 'lucide-react';
import { useAuth } from '@clerk/react';
import { useGetCatalog } from '@workspace/api-client-react';
import { useCart, fmtM } from '@/lib/cart';
import { sizePath } from '@/lib/sizes';

export function SiteHeader() {
  const { count, pulse } = useCart();
  const { isLoaded, isSignedIn } = useAuth();
  return (
    <header className="sticky top-0 z-40 bg-secondary text-secondary-foreground">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link
          href="/#catalog"
          onClick={(event) => {
            const catalog = document.getElementById('catalog');
            if (!catalog) return;
            event.preventDefault();
            catalog.scrollIntoView({
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
              block: 'start',
            });
          }}
          aria-label="Тенти PLANDEKA — обрати розмір"
          className="flex items-center gap-2.5"
          data-testid="link-home"
        >
          <span className="relative grid h-9 w-9 place-items-center rounded-sm bg-primary">
            <span className="eyelet" />
          </span>
          <span className="leading-none">
            <span className="block text-[10px] font-bold uppercase tracking-[0.25em] text-accent">Тенти</span>
            <span className="font-display text-lg font-black">PLANDEKA</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-semibold md:flex">
          <a href={`${import.meta.env.BASE_URL}#catalog`} className="opacity-80 transition hover:text-accent hover:opacity-100">Розміри і ціни</a>
          <a href={`${import.meta.env.BASE_URL}#uses`} className="opacity-80 transition hover:text-accent hover:opacity-100">Для чого</a>
          <a href={`${import.meta.env.BASE_URL}#delivery`} className="opacity-80 transition hover:text-accent hover:opacity-100">Доставка</a>
          <a href={`${import.meta.env.BASE_URL}#faq`} className="opacity-80 transition hover:text-accent hover:opacity-100">Питання</a>
        </nav>
        <div className="flex items-center gap-2">
          {isLoaded && isSignedIn ? (
            <Link
              href="/admin"
              data-testid="link-cabinet"
              className="px-1.5 text-xs font-semibold text-accent transition hover:opacity-80"
            >
              Кабінет
            </Link>
          ) : (
            <Link
              href="/sign-in"
              data-testid="link-sign-in"
              className="px-1.5 text-xs font-semibold opacity-70 transition hover:text-accent hover:opacity-100"
            >
              Вхід
            </Link>
          )}
          <a
            href="tel:+380966076787"
            aria-label="Зателефонувати: 096 607 67 87"
            className="flex h-10 items-center gap-2 rounded-sm border border-secondary-foreground/25 px-2.5 text-sm font-bold transition hover:border-accent hover:text-accent sm:px-3"
          >
            <PhoneCall className="h-4 w-4" />
            <span className="hidden sm:inline">096 607 67 87</span>
          </a>
          <Link
            href="/checkout"
            data-testid="button-cart"
            className="flex items-center gap-2 rounded-sm bg-accent px-3.5 py-2 text-sm font-bold text-accent-foreground transition hover:-translate-y-0.5"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Кошик</span>
            <span key={pulse} data-testid="text-cart-count" className={`font-num grid h-6 min-w-6 place-items-center rounded-full bg-secondary px-1.5 text-xs text-accent ${pulse ? 'bump' : ''}`}>
              {count}
            </span>
          </Link>
        </div>
      </div>
      <div className="tape h-1.5" />
    </header>
  );
}

export function SiteFooter() {
  const catalog = useGetCatalog();
  const sizes = catalog.data?.sizes ?? [];
  return (
    <footer className="mt-24 bg-secondary text-secondary-foreground">
      <div className="tape h-1.5" />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
        <div>
          <p className="font-display text-2xl font-black">PLANDEKA</p>
          <p className="mt-2 text-sm opacity-70">Нові польські тенти (брезенти) з люверсами — для дров, сіна, причепа, будматеріалів і даху. Відправляємо Новою Поштою по всій Україні.</p>
        </div>
        <div className="text-sm opacity-80">
          <p className="font-bold text-accent">Оплата</p>
          <p className="mt-2">Накладений платіж або передоплата на картку</p>
          <Link href="/dostavka-i-oplata" data-testid="link-footer-delivery" className="mt-2 inline-block underline-offset-2 transition hover:text-accent hover:underline">Доставка й оплата — умови</Link>
          <p className="mt-4 font-bold text-accent">Повернення</p>
          <Link href="/povernennya" data-testid="link-footer-returns" className="mt-2 inline-block underline-offset-2 transition hover:text-accent hover:underline">14 днів на повернення — умови</Link>
        </div>
        <div className="text-sm opacity-80">
          <p className="font-bold text-accent">Важливо</p>
          <p className="mt-2">Допуск розміру ±5% — так заявляє виробник.</p>
          <p className="mt-4 font-bold text-accent">Зателефонуйте для замовлення</p>
          <a href="tel:+380966076787" className="mt-1 inline-flex items-center gap-2 text-base font-bold text-secondary-foreground transition hover:text-accent">
            <PhoneCall className="h-4 w-4" />
            096 607 67 87
          </a>
          <a href="mailto:plandeka.shop@gmail.com" className="mt-2 block break-all text-sm underline-offset-2 transition hover:text-accent hover:underline" data-testid="link-footer-email">
            plandeka.shop@gmail.com
          </a>
        </div>
      </div>
      {sizes.length > 0 && (
        <nav aria-label="Розміри тентів" className="mx-auto max-w-6xl border-t border-secondary-foreground/15 px-4 py-8">
          <p className="text-sm font-bold text-accent">Тенти за розміром</p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {sizes.map((s) => (
              <li key={s.id}>
                <Link href={sizePath(s.width, s.length)} data-testid={`link-footer-size-${s.id}`} className="opacity-75 transition hover:text-accent hover:opacity-100">
                  Тент {fmtM(s.width)}×{fmtM(s.length)} м
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <p className="pb-8 text-center text-xs opacity-50">© {new Date().getFullYear()} Тенти PLANDEKA</p>
    </footer>
  );
}
