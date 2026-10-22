/** Helpers that turn raw visit data into plain-Ukrainian labels for the owner. */

const SOURCE_RULES: Array<[RegExp, string]> = [
  [/olx/, "OLX"],
  [/google/, "Google"],
  [/(facebook|fb\.com|^fb$|fbclid)/, "Facebook"],
  [/instagram|^ig$/, "Instagram"],
  [/(t\.me|telegram|^tg$)/, "Telegram"],
  [/viber/, "Viber"],
  [/(youtube|youtu\.be)/, "YouTube"],
  [/tiktok/, "TikTok"],
  [/prom\.ua|^prom$/, "Prom.ua"],
  [/bing/, "Bing"],
  [/(yandex|ya\.ru)/, "Yandex"],
  [/duckduckgo/, "DuckDuckGo"],
];

export function referrerHost(referrer: string | undefined): string | null {
  if (!referrer) return null;
  try {
    return new URL(referrer).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

export function classifySource(
  utmSource: string | undefined,
  host: string | null,
): string {
  const candidates = [utmSource?.toLowerCase().trim(), host].filter(
    (v): v is string => !!v,
  );
  for (const c of candidates) {
    for (const [re, name] of SOURCE_RULES) if (re.test(c)) return name;
  }
  if (utmSource?.trim()) return utmSource.trim().slice(0, 40);
  if (host) return host;
  return "Прямий захід";
}

const BOT_RE =
  /(bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|curl|wget|python-requests|httpclient)/i;

export function isBot(ua: string): boolean {
  return !ua || BOT_RE.test(ua);
}

export function parseUserAgent(ua: string, screenWidth?: number) {
  let os = "Інше";
  if (/android/i.test(ua)) os = "Android";
  else if (/iphone|ipad|ipod/i.test(ua)) os = "iOS";
  else if (/windows/i.test(ua)) os = "Windows";
  else if (/mac os x|macintosh/i.test(ua)) os = "macOS";
  else if (/linux/i.test(ua)) os = "Linux";

  let browser = "Інший";
  if (/FBAN|FBAV/.test(ua)) browser = "Facebook (додаток)";
  else if (/Instagram/.test(ua)) browser = "Instagram (додаток)";
  else if (/Telegram/i.test(ua)) browser = "Telegram (додаток)";
  else if (/Viber/i.test(ua)) browser = "Viber (додаток)";
  else if (/Edg\//.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/.test(ua)) browser = "Opera";
  else if (/SamsungBrowser/.test(ua)) browser = "Samsung Internet";
  else if (/YaBrowser/.test(ua)) browser = "Яндекс";
  else if (/CriOS|Chrome\//.test(ua)) browser = "Chrome";
  else if (/FxiOS|Firefox\//.test(ua)) browser = "Firefox";
  else if (/Safari\//.test(ua)) browser = "Safari";

  let device = "Комп'ютер";
  if (/ipad|tablet/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua)))
    device = "Планшет";
  else if (/mobi|iphone|ipod|android/i.test(ua)) device = "Телефон";
  else if (screenWidth && screenWidth < 768) device = "Телефон";

  return { os, browser, device };
}

export function visitorLabel(visitorId: string): string {
  return `Відвідувач ${visitorId.slice(0, 4).toUpperCase()}`;
}

const fmt = (n: number) => String(n).replace(".", ",");

export type SizeLookup = Map<number, { width: number; length: number }>;

function sizeText(sizes: SizeLookup, sizeId: number | null, grams: number | null) {
  const s = sizeId != null ? sizes.get(sizeId) : undefined;
  const parts: string[] = [];
  if (s) parts.push(`${fmt(s.width)}×${fmt(s.length)} м`);
  if (grams) parts.push(`${grams} г/м²`);
  return parts.join(", ");
}

const SECTION_LABELS: Record<string, string> = {
  catalog: "Переглянув розміри і ціни",
  uses: "Переглянув розділ «Для чого»",
  delivery: "Переглянув умови доставки",
  faq: "Переглянув питання і відповіді",
};

export function pageName(path: string): string {
  const clean = path.split("#")[0].split("?")[0] || "/";
  if (clean === "/") return "Головна (каталог)";
  if (clean.startsWith("/checkout")) return "Оформлення замовлення";
  if (clean.startsWith("/order/")) return "Підтвердження замовлення";
  return clean;
}

export function stepLabel(
  ev: {
    type: string;
    path: string;
    sizeId: number | null;
    densityGrams: number | null;
    label: string | null;
  },
  sizes: SizeLookup,
): string {
  switch (ev.type) {
    case "pageview":
      return `Відкрив: ${pageName(ev.path)}`;
    case "size_select":
      return `Обрав розмір ${sizeText(sizes, ev.sizeId, ev.densityGrams)}`;
    case "density_select":
      return `Обрав щільність ${ev.densityGrams ?? ""} г/м²`;
    case "add_to_cart":
      return `Додав у кошик: ${sizeText(sizes, ev.sizeId, ev.densityGrams)}`;
    case "remove_from_cart":
      return `Прибрав з кошика: ${sizeText(sizes, ev.sizeId, ev.densityGrams)}`;
    case "phone_click":
      return "Натиснув на номер телефону";
    case "checkout_start":
      return "Почав заповнювати замовлення";
    case "section_view":
      return SECTION_LABELS[ev.label ?? ""] ?? `Переглянув розділ ${ev.label ?? ""}`;
    case "order_placed":
      return `Оформив замовлення ${ev.label ?? ""}`.trim();
    default:
      return ev.type;
  }
}

/** Kyiv-local calendar parts for bucketing charts. */
const kyivFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Kyiv",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
  weekday: "short",
});
const WEEKDAYS: Record<string, number> = {
  Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7,
};

export function kyivParts(d: Date) {
  const parts = Object.fromEntries(
    kyivFmt.formatToParts(d).map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
    weekday: WEEKDAYS[parts.weekday] ?? 1,
  };
}

/** List of Kyiv dates (YYYY-MM-DD) covering the last `days` days, oldest first. */
export function kyivDateRange(days: number, now = new Date()): string[] {
  const out: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    out.push(kyivParts(new Date(now.getTime() - i * 86_400_000)).date);
  }
  return [...new Set(out)];
}
