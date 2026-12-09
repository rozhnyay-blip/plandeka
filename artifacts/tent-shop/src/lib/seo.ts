// Per-route title/robots/canonical for the SPA. Default (home) tags live in index.html.
/** Published address. Search tags must always point here, never at the dev preview. */
export const PROD_URL = (
  import.meta.env.VITE_SITE_URL || 'https://maghazin-tientiv-plandeka.replit.app'
).replace(/\/+$/, '');

const HOME_TITLE = 'Тент брезент купити — сіра плівка, накриття, навіс | PLANDEKA';
const HOME_DESCRIPTION =
  'Тент, брезент, сіре тентове полотно з люверсами для накриття і навісу. 14 розмірів від 2×3 до 15×20 м, від 300 грн. Доставка Новою Поштою по Україні.';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setCanonical(path: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = `${PROD_URL}${path}`;
  upsertMeta('property', 'og:url', `${PROD_URL}${path}`);
}

/** Title, description and canonical for an indexable page. */
export function setPageMeta({ title, description, path }: { title: string; description: string; path: string }) {
  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'robots', 'index, follow, max-image-preview:large');
  setCanonical(path);
}

export function applyRouteSeo(path: string) {
  if (path === '/' || path === '') {
    setPageMeta({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: '/' });
    return;
  }
  // Size and landing pages set their own tags once their data has loaded.
  if (path.startsWith('/tent/') || path.startsWith('/tenty/') || path.startsWith('/tenty-dlia/') || path === '/povernennya' || path === '/dostavka-i-oplata') return;
  const titles: [RegExp, string][] = [
    [/^\/checkout/, 'Оформлення замовлення | Тенти PLANDEKA'],
    [/^\/order\//, 'Замовлення прийнято | Тенти PLANDEKA'],
    [/^\/(admin|sign-in|sign-up)/, 'Кабінет | Тенти PLANDEKA'],
  ];
  document.title = titles.find(([re]) => re.test(path))?.[1] ?? 'Сторінку не знайдено | Тенти PLANDEKA';
  // Service pages must not appear in search results.
  upsertMeta('name', 'robots', 'noindex, nofollow');
}

export function markNoIndex(title: string) {
  document.title = title;
  upsertMeta('name', 'robots', 'noindex, nofollow');
}

/** Replace a structured-data block; returns a cleanup that removes it. */
export function setJsonLd(id: string, data: unknown) {
  document.getElementById(id)?.remove();
  const s = document.createElement('script');
  s.type = 'application/ld+json';
  s.id = id;
  s.text = JSON.stringify(data);
  document.head.appendChild(s);
  return () => s.remove();
}

type Offer = { price: number; available: boolean };

/** Home page product markup with live prices, so Google shows the real price range. */
export function setProductJsonLd(sizesCount: number, offers: Offer[], origin: string) {
  const inStock = offers.filter((o) => o.available);
  const pool = inStock.length ? inStock : offers;
  if (!pool.length) return () => {};
  const prices = pool.map((o) => o.price);
  return setJsonLd('ld-product', {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Тент PLANDEKA з люверсами (брезент)',
    description: `Сірий тент (брезент) PLANDEKA з Польщі: ${sizesCount} розмірів від 2×3 до 15×20 м, щільність 120 і 160 г/м², металеві люверси приблизно кожен метр, посилені кути.`,
    brand: { '@type': 'Brand', name: 'PLANDEKA' },
    image: [`${origin}/photos/IMG_9193.jpeg`, `${origin}/photos/IMG_9156.jpeg`, `${origin}/photos/IMG_9192.jpeg`],
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'UAH',
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: pool.length,
      availability: inStock.length ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@id': `${PROD_URL}/#store` },
    },
  });
}
