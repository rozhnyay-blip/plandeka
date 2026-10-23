// Per-route title/robots for the SPA. Default (home) tags live in index.html.
const HOME_TITLE = 'Тент брезент купити — тенти з люверсами від 300 грн | PLANDEKA';

function setRobots(content: string) {
  let el = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (!el) {
    el = document.createElement('meta');
    el.name = 'robots';
    document.head.appendChild(el);
  }
  el.content = content;
}

export function applyRouteSeo(path: string) {
  if (path === '/' || path === '') {
    document.title = HOME_TITLE;
    setRobots('index, follow, max-image-preview:large');
    return;
  }
  const titles: [RegExp, string][] = [
    [/^\/checkout/, 'Оформлення замовлення | Тенти PLANDEKA'],
    [/^\/order\//, 'Замовлення прийнято | Тенти PLANDEKA'],
    [/^\/(admin|sign-in|sign-up)/, 'Кабінет | Тенти PLANDEKA'],
  ];
  document.title = titles.find(([re]) => re.test(path))?.[1] ?? 'Сторінку не знайдено | Тенти PLANDEKA';
  // Service pages must not appear in search results.
  setRobots('noindex, nofollow');
}

type Offer = { price: number; available: boolean };

/** Product markup with live prices, so Google shows the real price range. */
export function setProductJsonLd(sizesCount: number, offers: Offer[], origin: string) {
  const id = 'ld-product';
  document.getElementById(id)?.remove();
  const inStock = offers.filter((o) => o.available);
  const pool = inStock.length ? inStock : offers;
  if (!pool.length) return () => {};
  const prices = pool.map((o) => o.price);
  const data = {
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
      seller: { '@id': `${origin}/#store` },
    },
  };
  const s = document.createElement('script');
  s.type = 'application/ld+json';
  s.id = id;
  s.text = JSON.stringify(data);
  document.head.appendChild(s);
  return () => s.remove();
}
