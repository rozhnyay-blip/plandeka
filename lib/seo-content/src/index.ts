/**
 * Single source of truth for size-page SEO: URLs, titles, descriptions, H1,
 * on-page copy, FAQ and structured data.
 *
 * Used by BOTH the API server (renders tags + content into the initial HTML so
 * crawlers and link previews see them without JavaScript) and the storefront
 * (renders the same copy after hydration). Keeping one module guarantees the
 * FAQ markup always matches the visible FAQ, which Google requires.
 *
 * Page model (see docs/seo-semantic-core.md):
 *   /tent/3x4      size hub    — generic queries ("тент 3х4", "брезент 3х4")
 *   /tent/3x4-120  density page — light/budget intent ("тент 3х4 120", "легкий")
 *   /tent/3x4-160  density page — durability intent ("посилений тент 3х4")
 */

/** Only `grams` drives the copy; the catalog's other density fields are accepted as-is. */
export type SeoDensity = { grams: number };
export type SeoPrice = { densityGrams: number; price: number; available: boolean };
export type SeoSize = {
  width: number;
  length: number;
  area: number;
  popular?: boolean;
  prices: SeoPrice[];
};

export const BRAND = "PLANDEKA";
export const STORE_PHONE = "+380966076787";
export const RETURN_DAYS = 14;
export const PHOTOS = ["IMG_9193.jpeg", "IMG_9156.jpeg", "IMG_9192.jpeg", "IMG_9202.jpeg"];

// ---------------------------------------------------------------------------
// URLs
// ---------------------------------------------------------------------------

const slugNum = (n: number) => String(n).replace(".", "-");
/** Human number with a decimal comma: 2.5 → "2,5". */
export const num = (n: number) => String(n).replace(".", ",");

export const sizeSlug = (w: number, l: number) => `${slugNum(w)}x${slugNum(l)}`;
export const sizePath = (w: number, l: number) => `/tent/${sizeSlug(w, l)}`;
export const densitySlug = (w: number, l: number, grams: number) => `${sizeSlug(w, l)}-${grams}`;
export const densityPath = (w: number, l: number, grams: number) => `/tent/${densitySlug(w, l, grams)}`;

/** "3×4 м" for headings and body copy. */
export const dimsLabel = (w: number, l: number) => `${num(w)}×${num(l)} м`;
/** "3х4" with Cyrillic х — how Ukrainians type sizes into search; used in titles. */
const dimsQuery = (w: number, l: number) => `${num(w)}х${num(l)}`;
/** "3 на 4" — the spoken form, the second most common way the query is typed. */
const dimsSpoken = (w: number, l: number) => `${num(w)} на ${num(l)}`;

export type ResolvedTentSlug<S extends SeoSize> = { size: S; grams: number | null };

/**
 * Resolve a /tent/:slug value. A plain size slug is the hub; "<size>-<grams>"
 * is a density page, but only for densities that actually exist (so a decimal
 * size like "2-5x3" is never mistaken for a density suffix).
 */
export function resolveTentSlug<S extends SeoSize>(
  slug: string,
  sizes: S[],
  densities: SeoDensity[],
): ResolvedTentSlug<S> | null {
  const hub = sizes.find((s) => sizeSlug(s.width, s.length) === slug);
  if (hub) return { size: hub, grams: null };
  const m = /^(.+)-(\d+)$/.exec(slug);
  if (!m) return null;
  const grams = Number(m[2]);
  if (!densities.some((d) => d.grams === grams)) return null;
  const size = sizes.find((s) => sizeSlug(s.width, s.length) === m[1]);
  if (!size || !size.prices.some((p) => p.densityGrams === grams)) return null;
  return { size, grams };
}

// ---------------------------------------------------------------------------
// Copy
// ---------------------------------------------------------------------------

/** Light = the lightest density in the catalog; everything heavier is "посилений". */
const isLight = (grams: number, densities: SeoDensity[]) =>
  grams <= Math.min(...densities.map((d) => d.grams));

type SizeCopy = {
  /** One-sentence scene: what this size is typically bought for. */
  scene: string;
  uses: { light: string[]; strong: string[] };
  /** Short genitive phrase for meta descriptions: "Для дров, мангалу, техніки". */
  meta: { light: string; strong: string };
  tip?: string;
};

const COPY: Record<string, SizeCopy> = {
  "2x3": {
    scene: "Найменший тент у лінійці — щоб накрити те, що стоїть біля хати: мотоблок, генератор, садові меблі чи невелику поленницю.",
    uses: {
      light: ["Невелика поленниця біля хати", "Садові меблі на зиму", "Мангал, генератор, мотоблок"],
      strong: ["Легковий причіп", "Квадроцикл чи мотоцикл надворі", "Техніка під відкритим небом увесь сезон"],
    },
    meta: { light: "Для дров, мангалу, техніки", strong: "для легкового причепа й техніки" },
    tip: "Легковий причіп із кузовом 2×1,3 м тент 2×3 м накриває з невеликим звисом для кріплення.",
  },
  "3x4": {
    scene: "Найпопулярніший розмір: накриває кузов причепа, поленницю на зиму чи піддони з будматеріалами.",
    uses: {
      light: ["Поленниця дров на зиму", "Піддони з цементом, цеглою, плиткою", "Пісок і щебінь на ділянці"],
      strong: ["Легковий причіп із бортами", "Авто чи мотоцикл на відкритому майданчику", "Дрова, що стоять надворі не один сезон"],
    },
    meta: { light: "Для дров і будматеріалів", strong: "для причепа, авто, тривалого використання" },
    tip: "Тент 3×4 м закриває штабель приблизно 2×3 м разом із боками — беріть із запасом 0,5 м на кожен бік.",
  },
  "3x5": {
    scene: "Довгий вузький формат — під причіп, човен чи штабель уздовж паркану.",
    uses: {
      light: ["Дрова вздовж стіни чи паркану", "Човен або байдарка", "Будматеріали на вузькому майданчику"],
      strong: ["Причіп із довгим кузовом", "Човен, що зимує надворі", "Навіс над входом чи терасою"],
    },
    meta: { light: "Укриття дров, техніки, причепа", strong: "для причепа й альтанки" },
    tip: "З 15 м² діє звичайна ціна за квадратний метр, без доплати за малий розмір.",
  },
  "4x5": {
    scene: "Майже квадратний формат — зручно накрити альтанку, піддони чи зробити тимчасовий навіс.",
    uses: {
      light: ["Піддони з будматеріалами", "Садова альтанка на зиму", "Тимчасовий навіс над столом"],
      strong: ["Навіс над терасою чи майданчиком", "Причіп-платформа", "Укриття, що весь сезон стоїть на вітрі"],
    },
    meta: { light: "Для альтанки, будматеріалів, навісу", strong: "для навісу й причепа-платформи" },
    tip: "Для навісу натягуйте тент мотузкою через люверси, а не дротом — так полотно не перетирається.",
  },
  "4x6": {
    scene: "Універсальний розмір для господарства: кузов пікапа, дрова на зиму або ділянка даху.",
    uses: {
      light: ["Дрова й вугілля на зиму", "Кузов пікапа", "Будматеріали під час ремонту"],
      strong: ["Ділянка даху під час ремонту покрівлі", "Навіс над авто", "Техніка, що стоїть надворі"],
    },
    meta: { light: "Для дров, будматеріалів, укриття даху", strong: "для навісу, даху, тривалого укриття" },
    tip: "Для даху беріть тент на 1 м більший за пошкоджену ділянку з кожного боку.",
  },
  "5x6": {
    scene: "Тент для невеликого господарства: тюки сіна, гараж без воріт, міні-трактор.",
    uses: {
      light: ["Тюки сіна й соломи", "Будматеріали на майданчику", "Сільгоспінвентар"],
      strong: ["Навіс над авто чи гаражем", "Міні-трактор і техніка", "Сіно, що зберігається до весни"],
    },
    meta: { light: "Для сіна, будматеріалів, техніки", strong: "для навісу, гаража, техніки" },
  },
  "5x8": {
    scene: "Подовжений формат для штабелів і техніки: пиломатеріали, сіно, невеликий трактор.",
    uses: {
      light: ["Пиломатеріали й утеплювач", "Сіно в тюках", "Техніка під час сезону"],
      strong: ["Навіс над подвір’ям чи майданчиком", "Частина даху під час ремонту", "Трактор надворі взимку"],
    },
    meta: { light: "Укриття сіна, техніки, будмайданчика", strong: "для навісу, даху, сіна на весь сезон" },
  },
  "6x8": {
    scene: "Великий тент для даху й господарства — один із найчастіше замовлених великих розмірів.",
    uses: {
      light: ["Ділянка даху під час ремонту", "Скирта сіна", "Будмайданчик"],
      strong: ["Покрівля на кілька тижнів чи місяців", "Кузов вантажівки", "Сіно й солома до весни"],
    },
    meta: { light: "Для накриття даху, сіна, будматеріалів", strong: "для даху, вантажівки, сіна" },
    tip: "Для накриття даху тент кріплять через люверси до лат або обтяжують по краях — не пробивайте полотно цвяхами.",
  },
  "6x10": {
    scene: "Довгий тент для будмайданчика, вантажівки чи довгого штабеля.",
    uses: {
      light: ["Будмайданчик і матеріали", "Довгий штабель дров чи пиломатеріалів", "Сільгосптехніка"],
      strong: ["Кузов вантажівки", "Тимчасовий склад під відкритим небом", "Покрівля невеликого будинку"],
    },
    meta: { light: "Для будмайданчика, сіна, техніки", strong: "для вантажівки, складу, тривалого укриття" },
  },
  "8x10": {
    scene: "Тент для даху будинку, урожаю чи великого штабеля.",
    uses: {
      light: ["Дах будинку під час ремонту", "Урожай і корми", "Великий штабель будматеріалів"],
      strong: ["Дах на тривалий термін", "Агротехніка надворі", "Склад під відкритим небом"],
    },
    meta: { light: "Накриття даху, будматеріалів, урожаю", strong: "для даху, складу, агротехніки" },
  },
  "8x12": {
    scene: "Майже 100 м² полотна — для великих дахів, тюків сіна й техніки.",
    uses: {
      light: ["Великий дах під час ремонту", "Тюки сіна", "Будмайданчик"],
      strong: ["Тюки сіна до наступного сезону", "Комбайн чи трактор", "Великий навіс"],
    },
    meta: { light: "Для даху, будмайданчика, сільгосптехніки", strong: "для тюків сіна, даху, складу" },
  },
  "10x12": {
    scene: "Тент для ферми, складу чи даху великого будинку.",
    uses: {
      light: ["Дах великого будинку", "Корми й урожай", "Будматеріали на об’єкті"],
      strong: ["Склад під відкритим небом", "Ферма й техніка", "Покрівля на тривалий термін"],
    },
    meta: { light: "Накриття даху, ферми, будматеріалів", strong: "для складу, ферми, даху на тривалий термін" },
  },
  "10x15": {
    scene: "150 м² — щоб накрити скирту, ангар без стін або великий об’єкт.",
    uses: {
      light: ["Скирта сіна чи соломи", "Великий будмайданчик", "Урожай на току"],
      strong: ["Склад і ферма", "Навіс над технікою", "Покрівля складу"],
    },
    meta: { light: "Для великих площ: дах, сіно, техніка", strong: "для складу, ферми, великих покрівель" },
  },
  "15x20": {
    scene: "Найбільший тент: 300 м² для ангара, ферми, зерна на току чи даху складу.",
    uses: {
      light: ["Зерно й урожай на току", "Ангар чи склад", "Великі будівельні об’єкти"],
      strong: ["Покрівля складу чи ангара", "Ферма й велика техніка", "Промислове накриття на сезон"],
    },
    meta: { light: "Для ангара, даху, ферми", strong: "для ангара, складу, ферми" },
  },
};

/** Fallback for sizes the owner adds later, grouped by area. */
function copyFor(s: SeoSize): SizeCopy {
  const known = COPY[sizeSlug(s.width, s.length)];
  if (known) return known;
  if (s.area < 15)
    return {
      scene: "Невеликий тент для господарства — накрити техніку, дрова чи садові меблі.",
      uses: { light: ["Дрова біля хати", "Садові меблі", "Невелика техніка"], strong: ["Легковий причіп", "Мотоцикл чи квадроцикл", "Техніка надворі весь сезон"] },
      meta: { light: "Для дров, меблів, техніки", strong: "для причепа й техніки" },
    };
  if (s.area < 40)
    return {
      scene: "Середній тент — причіп, дрова на зиму, будматеріали чи невеликий навіс.",
      uses: { light: ["Дрова на зиму", "Будматеріали", "Кузов пікапа"], strong: ["Причіп", "Навіс над авто", "Ділянка даху"] },
      meta: { light: "Для дров, будматеріалів, пікапа", strong: "для причепа, навісу, даху" },
    };
  if (s.area < 100)
    return {
      scene: "Великий тент для даху, сіна й техніки.",
      uses: { light: ["Дах під час ремонту", "Сіно в тюках", "Будмайданчик"], strong: ["Покрівля надовго", "Вантажівка", "Техніка надворі"] },
      meta: { light: "Для даху, сіна, будмайданчика", strong: "для даху, вантажівки, техніки" },
    };
  return {
    scene: "Дуже великий тент для ферми, складу чи великих покрівель.",
    uses: { light: ["Скирти сіна", "Склад", "Великий об’єкт"], strong: ["Покрівля складу", "Ферма", "Промислове накриття"] },
    meta: { light: "Для ферми, складу, покрівлі", strong: "для складу, ферми, покрівлі" },
  };
}

const DENSITY_COPY = {
  light: (g: number) =>
    `Щільність ${g} г/м² — легше полотно за доступною ціною. Воно так само не пропускає воду й має ті самі металеві люверси та посилені кути, що й посилений тент. Оптимальне для сезонного накриття, будмайданчика й задач, де тент не тріпає вітер щодня.`,
  strong: (g: number, lightG: number | null) =>
    `Щільність ${g} г/м²${lightG ? ` — на ${Math.round(((g - lightG) / lightG) * 100)}% щільніше полотно, ніж ${lightG} г/м²` : " — щільне полотно"}, міцніше на розрив. Обирайте його, коли тент натягнутий на вітрі, треться об борти причепа чи стоїть надворі місяцями.`,
};

// ---------------------------------------------------------------------------
// Page model
// ---------------------------------------------------------------------------

export type FaqItem = { q: string; a: string };
export type Crumb = { name: string; path: string };

export type TentPageSeo = {
  kind: "hub" | "density";
  grams: number | null;
  path: string;
  title: string;
  description: string;
  keywords: string;
  /** H1 split so the UI can accent the second half. */
  h1: { main: string; accent: string };
  eyebrow: string;
  scene: string;
  densityNote: string | null;
  uses: string[];
  tip: string | null;
  faq: FaqItem[];
  breadcrumbs: Crumb[];
  /** The other density pages of the same size (for "120 чи 160" links). */
  siblings: { grams: number; path: string; label: string; price: number; available: boolean; active: boolean }[];
  /** Same-density pages of the neighbouring sizes (internal linking). */
  neighbours: { label: string; path: string; price: number | null }[];
  jsonLd: unknown[];
};

const priceText = (n: number) => `${n.toLocaleString("uk-UA").replace(/ /g, " ")} грн`;
const weightKg = (area: number, grams: number) => Math.round(((area * grams) / 1000) * 10) / 10;

export function densityLabel(grams: number, densities: SeoDensity[]) {
  return isLight(grams, densities) ? "легкий" : "посилений";
}

export function buildTentPageSeo(opts: {
  size: SeoSize;
  sizes: SeoSize[];
  densities: SeoDensity[];
  grams: number | null;
  origin: string;
}): TentPageSeo {
  const { size, sizes, densities, grams, origin } = opts;
  const w = size.width;
  const l = size.length;
  const copy = copyFor(size);
  const label = dimsLabel(w, l);
  const q = dimsQuery(w, l);
  const spoken = dimsSpoken(w, l);
  const perimeter = 2 * (w + l);
  const eyelets = Math.round(perimeter);
  const hubPath = sizePath(w, l);
  const lightG = Math.min(...densities.map((d) => d.grams));

  const priceOf = (g: number) => size.prices.find((p) => p.densityGrams === g);
  const ordered = densities
    .filter((d) => priceOf(d.grams))
    .map((d) => ({ d, p: priceOf(d.grams)! }));

  const siblings = ordered.map(({ d, p }) => ({
    grams: d.grams,
    path: densityPath(w, l, d.grams),
    label: `${isLight(d.grams, densities) ? "Легкий" : "Посилений"} ${d.grams} г/м²`,
    price: p.price,
    available: p.available,
    active: d.grams === grams,
  }));

  const idx = sizes.findIndex((s) => s.width === w && s.length === l);
  const neighbours = sizes
    .filter((_, i) => i !== idx && Math.abs(i - idx) <= 2)
    .map((s) => {
      const p = grams != null ? s.prices.find((x) => x.densityGrams === grams) : null;
      const min = Math.min(...s.prices.map((x) => x.price));
      return {
        label: dimsLabel(s.width, s.length),
        path: grams != null ? densityPath(s.width, s.length, grams) : sizePath(s.width, s.length),
        price: grams != null ? (p?.price ?? null) : min,
      };
    });

  const photos = PHOTOS.slice(0, 3).map((p) => `${origin}/photos/${p}`);
  const store = { "@id": `${origin}/#store` };
  const returnPolicy = {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "UA",
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: RETURN_DAYS,
    returnMethod: "https://schema.org/ReturnByMail",
    merchantReturnLink: `${origin}/povernennya`,
  };
  const offerFor = (g: number, p: SeoPrice) => ({
    "@type": "Offer",
    sku: `PLD-${sizeSlug(w, l)}-${g}`,
    url: `${origin}${densityPath(w, l, g)}`,
    price: p.price,
    priceCurrency: "UAH",
    itemCondition: "https://schema.org/NewCondition",
    availability: p.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    seller: store,
    hasMerchantReturnPolicy: returnPolicy,
  });

  const deliveryFaq: FaqItem = {
    q: "Як швидко доставите і як оплатити?",
    a: "Відправляємо Новою Поштою у відділення або поштомат по всій Україні. Оплата при отриманні або передоплатою на картку. Після замовлення телефонуємо й підтверджуємо деталі.",
  };
  const eyeletsFaq: FaqItem = {
    q: `Скільки люверсів на тенті ${label}?`,
    a: `Металеві люверси йдуть по всьому периметру приблизно кожен метр — близько ${eyelets} шт на периметр ${num(perimeter)} м. Кути посилені.`,
  };
  const waterFaq: FaqItem = {
    q: "Тент пропускає воду?",
    a: "Ні, полотно водонепроникне: тканий армований поліетилен з покриттям. Натягуйте тент без провисань, щоб на ньому не збиралася вода.",
  };

  // ------------------------------------------------------------------ hub
  if (grams == null) {
    const inStock = ordered.filter((o) => o.p.available);
    const minPrice = Math.min(...(inStock.length ? inStock : ordered).map((o) => o.p.price));
    const list = ordered
      .map(({ d, p }) => `${isLight(d.grams, densities) ? "" : "посилений "}${d.grams} г/м² — ${p.price} грн`)
      .join(", ");
    const faq: FaqItem[] = [
      {
        q: `Скільки коштує тент ${label}?`,
        a: `${ordered.map(({ d, p }) => `${isLight(d.grams, densities) ? "Легкий" : "Посилений"} ${d.grams} г/м² — ${priceText(p.price)}`).join("; ")}. Ціна за весь тент, люверси вже включені.`,
      },
      {
        q: `Скільки важить тент ${label}?`,
        a: `Орієнтовно ${ordered.map(({ d }) => `${num(weightKg(size.area, d.grams))} кг (${d.grams} г/м²)`).join(" або ")} — розраховано за площею ${num(size.area)} м² і щільністю, без упаковки.`,
      },
      eyeletsFaq,
      {
        q: `Який тент ${label} обрати: ${ordered.map((o) => o.d.grams).join(" чи ")}?`,
        a: `Для сезонного накриття — дров, будматеріалів, урожаю — достатньо ${lightG} г/м². Якщо тент стоятиме надворі місяцями, на вітрі чи на причепі, беріть посилений${ordered.length > 1 ? ` ${ordered[ordered.length - 1].d.grams} г/м²` : ""}: він міцніший на розрив.`,
      },
      waterFaq,
      deliveryFaq,
    ];
    return {
      kind: "hub",
      grams: null,
      path: hubPath,
      title: `Тент ${q} м — ціна від ${minPrice} грн | ${BRAND}`,
      description: `Сірий тент (брезент) ${spoken} м з люверсами: ${list}. Порівняйте й замовте з доставкою Новою Поштою.`,
      keywords: `тент ${q}, тент ${spoken}, брезент ${q}, тарпаулін ${q}, тент ${q} ціна, тент ${q} купити`,
      h1: { main: `Тент ${label}`, accent: "з люверсами" },
      eyebrow: `Тент-брезент · ${num(size.area)} м²`,
      scene: copy.scene,
      densityNote: null,
      uses: [...copy.uses.light, ...copy.uses.strong],
      tip: copy.tip ?? null,
      faq,
      breadcrumbs: [
        { name: "Тенти PLANDEKA", path: "/" },
        { name: "Розміри і ціни", path: "/#catalog" },
        { name: `Тент ${label}`, path: hubPath },
      ],
      siblings,
      neighbours,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "Product",
          name: `Тент ${BRAND} ${label} з люверсами`,
          description: `Сірий тент (брезент) ${BRAND} ${label}, площа ${num(size.area)} м², металеві люверси по периметру, посилені кути. Щільність ${ordered.map((o) => o.d.grams).join(" або ")} г/м².`,
          sku: `PLD-${sizeSlug(w, l)}`,
          brand: { "@type": "Brand", name: BRAND },
          color: "сірий",
          image: photos,
          offers: ordered.map(({ d, p }) => ({ ...offerFor(d.grams, p), name: `${label}, ${d.grams} г/м²` })),
        },
        breadcrumbLd(origin, [
          { name: "Тенти PLANDEKA", path: "/" },
          { name: `Тент ${label}`, path: hubPath },
        ]),
        faqLd(faq),
      ],
    };
  }

  // -------------------------------------------------------------- density
  const light = isLight(grams, densities);
  const kind = light ? "light" : "strong";
  const own = priceOf(grams)!;
  const price = own.price;
  const others = ordered.filter((o) => o.d.grams !== grams);
  const kg = weightKg(size.area, grams);
  const path = densityPath(w, l, grams);

  const title = light
    ? `Тент ${q} м ${grams} г/м², ціна ${price} грн | ${BRAND}`
    : `Посилений тент ${q} м ${grams} г/м², ${price} грн | ${BRAND}`;

  let description = light
    ? `Сірий тент (брезент) ${spoken} м, ${grams} г/м² — ${price} грн. Люверси кожен метр, посилені кути. ${copy.meta.light}. Доставка Новою Поштою.`
    : `Посилений тент ${spoken} м, ${grams} г/м² — ${price} грн. Щільне полотно ${copy.meta.strong}. Люверси, посилені кути. Доставка Новою Поштою.`;
  if (description.length > 160) description = description.replace("Доставка Новою Поштою.", "Нова Пошта.");

  const compare = others.length
    ? light
      ? `Посилений ${others.map((o) => `${o.d.grams} г/м² — ${priceText(o.p.price)}`).join(", ")}: щільніший і міцніший на розрив. Обирайте його, якщо тент стоятиме надворі місяцями, на вітрі чи на причепі. Для сезонного накриття ${grams} г/м² вистачає з запасом.`
      : `Легкий ${others.map((o) => `${o.d.grams} г/м² — ${priceText(o.p.price)}`).join(", ")}: дешевший і легший, підходить для сезонного накриття. Посилений ${grams} г/м² беріть для причепа, навісу чи даху, де тент постійно під вітром і навантаженням.`
    : null;

  const faq: FaqItem[] = [
    {
      q: `Скільки коштує тент ${label} ${grams} г/м²?`,
      a: `${priceText(price)} за весь тент — люверси й посилені кути вже включені.${others.length ? ` ${others.map((o) => `${isLight(o.d.grams, densities) ? "Легкий" : "Посилений"} варіант ${o.d.grams} г/м² — ${priceText(o.p.price)}`).join("; ")}.` : ""}`,
    },
    {
      q: `Скільки важить тент ${label} ${grams} г/м²?`,
      a: `Орієнтовно ${num(kg)} кг: ${num(size.area)} м² × ${grams} г/м², без упаковки.`,
    },
    eyeletsFaq,
    ...(compare ? [{ q: `${ordered.map((o) => o.d.grams).join(" чи ")} г/м² — який тент ${label} обрати?`, a: compare }] : []),
    waterFaq,
    deliveryFaq,
  ];

  const crumbs: Crumb[] = [
    { name: "Тенти PLANDEKA", path: "/" },
    { name: "Розміри і ціни", path: "/#catalog" },
    { name: `Тент ${label}`, path: hubPath },
    { name: `${grams} г/м²`, path },
  ];

  const keywords = light
    ? `тент ${q} ${grams}, тент ${q} ${grams} г/м2, тент ${spoken} ${grams}, легкий тент ${q}, недорогий тент ${q}, брезент ${q}`
    : `тент ${q} ${grams}, тент ${q} ${grams} г/м2, посилений тент ${q}, щільний тент ${q}, міцний тент ${q}, тент ${q} на причіп`;

  return {
    kind: "density",
    grams,
    path,
    title,
    description,
    keywords,
    h1: light
      ? { main: `Тент ${label}`, accent: `${grams} г/м²` }
      : { main: `Посилений тент ${label}`, accent: `${grams} г/м²` },
    eyebrow: `${light ? "Легкий" : "Посилений"} тент · ${num(size.area)} м² · ≈ ${num(kg)} кг`,
    scene: copy.scene,
    densityNote: light ? DENSITY_COPY.light(grams) : DENSITY_COPY.strong(grams, lightG < grams ? lightG : null),
    uses: copy.uses[kind],
    tip: copy.tip ?? null,
    faq,
    breadcrumbs: crumbs,
    siblings,
    neighbours,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Product",
        name: `${light ? "Тент" : "Посилений тент"} ${BRAND} ${label}, ${grams} г/м²`,
        description: `${copy.scene} ${light ? DENSITY_COPY.light(grams) : DENSITY_COPY.strong(grams, lightG < grams ? lightG : null)}`,
        sku: `PLD-${sizeSlug(w, l)}-${grams}`,
        brand: { "@type": "Brand", name: BRAND },
        color: "сірий",
        material: `тканий армований поліетилен ${grams} г/м²`,
        weight: { "@type": "QuantitativeValue", value: kg, unitCode: "KGM" },
        width: { "@type": "QuantitativeValue", value: w, unitCode: "MTR" },
        depth: { "@type": "QuantitativeValue", value: l, unitCode: "MTR" },
        image: photos,
        isVariantOf: { "@type": "ProductGroup", productGroupID: `PLD-${sizeSlug(w, l)}`, url: `${origin}${hubPath}` },
        offers: offerFor(grams, own),
      },
      breadcrumbLd(origin, crumbs.filter((c) => !c.path.includes("#"))),
      faqLd(faq),
    ],
  };
}

function breadcrumbLd(origin: string, crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: `${origin}${c.path}`,
    })),
  };
}

function faqLd(faq: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}
