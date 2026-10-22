import { Link } from 'wouter';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '@/lib/cart';

export function SiteHeader() {
  const { count, pulse } = useCart();
  return (
    <header className="sticky top-0 z-40 bg-secondary text-secondary-foreground">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2.5" data-testid="link-home">
          <span className="relative grid h-9 w-9 place-items-center rounded-sm bg-primary">
            <span className="eyelet" />
          </span>
          <span className="leading-none">
            <span className="block text-[10px] font-bold uppercase tracking-[0.25em] text-accent">Тенти</span>
            <span className="font-display text-lg font-black">PLANDEKA</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-semibold md:flex">
          <a href="#catalog" className="opacity-80 transition hover:text-accent hover:opacity-100">Розміри і ціни</a>
          <a href="#uses" className="opacity-80 transition hover:text-accent hover:opacity-100">Для чого</a>
          <a href="#delivery" className="opacity-80 transition hover:text-accent hover:opacity-100">Доставка</a>
          <a href="#faq" className="opacity-80 transition hover:text-accent hover:opacity-100">Питання</a>
        </nav>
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
      <div className="tape h-1.5" />
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-secondary text-secondary-foreground">
      <div className="tape h-1.5" />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
        <div>
          <p className="font-display text-2xl font-black">PLANDEKA</p>
          <p className="mt-2 text-sm opacity-70">Нові польські тенти з люверсами. Відправляємо Новою Поштою по всій Україні.</p>
        </div>
        <div className="text-sm opacity-80">
          <p className="font-bold text-accent">Оплата</p>
          <p className="mt-2">Накладений платіж або передоплата на картку</p>
        </div>
        <div className="text-sm opacity-80">
          <p className="font-bold text-accent">Важливо</p>
          <p className="mt-2">Допуск розміру ±5% — так заявляє виробник.</p>
        </div>
      </div>
      <p className="pb-8 text-center text-xs opacity-50">© {new Date().getFullYear()} Тенти PLANDEKA</p>
    </footer>
  );
}
