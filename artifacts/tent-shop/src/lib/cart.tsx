import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type CartItem = { sizeId: number; densityGrams: number; quantity: number };

type CartCtx = {
  items: CartItem[];
  count: number;
  pulse: number;
  add: (sizeId: number, densityGrams: number, qty?: number) => void;
  setQty: (sizeId: number, densityGrams: number, qty: number) => void;
  remove: (sizeId: number, densityGrams: number) => void;
  clear: () => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = 'plandeka-cart-v1';

function load(): CartItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(load);
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items]);

  const same = (i: CartItem, s: number, d: number) => i.sizeId === s && i.densityGrams === d;

  const value: CartCtx = {
    items,
    pulse,
    count: items.reduce((a, i) => a + i.quantity, 0),
    add: (s, d, q = 1) => {
      setItems((prev) =>
        prev.some((i) => same(i, s, d))
          ? prev.map((i) => (same(i, s, d) ? { ...i, quantity: Math.min(100, i.quantity + q) } : i))
          : [...prev, { sizeId: s, densityGrams: d, quantity: q }],
      );
      setPulse((p) => p + 1);
    },
    setQty: (s, d, q) =>
      setItems((prev) => prev.map((i) => (same(i, s, d) ? { ...i, quantity: Math.max(1, Math.min(100, q)) } : i))),
    remove: (s, d) => setItems((prev) => prev.filter((i) => !same(i, s, d))),
    clear: () => setItems([]),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart outside provider');
  return c;
}

export const uah = (n: number) => `${Math.round(n).toLocaleString('uk-UA')} грн`;
export const photo = (f: string) => `${import.meta.env.BASE_URL}photos/${f}`;
export const fmtM = (n: number) => String(n).replace('.', ',');
