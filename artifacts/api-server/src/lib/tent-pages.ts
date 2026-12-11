import type { NextFunction, Request, Response } from "express";
import {
  buildTentPageSeo,
  densityPath,
  resolveTentSlug,
  type TentPageSeo,
} from "@workspace/seo-content";
import { loadCatalog } from "../routes/catalog";

/**
 * Server-side SEO for /tent/* pages.
 *
 * The storefront is a SPA, so without this every size page would ship the home
 * page's <title>, description and canonical until JavaScript runs. Crawlers
 * index JS pages late (and messengers/social previews never run JS), so we put
 * the real tags, structured data and a readable copy of the page into the
 * initial HTML. React replaces the #root content on load with the same copy,
 * built from the same @workspace/seo-content module.
 */

type Catalog = Awaited<ReturnType<typeof loadCatalog>>;

const CATALOG_TTL_MS = 60_000;
let cached: { at: number; data: Catalog } | null = null;

async function catalog(): Promise<Catalog> {
  if (!cached || Date.now() - cached.at > CATALOG_TTL_MS) {
    cached = { at: Date.now(), data: await loadCatalog() };
  }
  return cached.data;
}

const escText = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s: string) => escText(s).replace(/"/g, "&quot;");
/** JSON inside <script> must never contain "</" or it could close the tag. */
const jsonForScript = (v: unknown) => JSON.stringify(v).replace(/<\//g, "<\\/");
const uah = (n: number) => `${n.toLocaleString("uk-UA").replace(/\u00a0/g, " ")} грн`;

function setTag(html: string, re: RegExp, tag: string): string {
  return re.test(html) ? html.replace(re, tag) : html.replace("</head>", `    ${tag}\n  </head>`);
}

function setMeta(html: string, attr: "name" | "property", key: string, content: string) {
  return setTag(
    html,
    new RegExp(`<meta ${attr}="${key}" content="[^"]*"\\s*/?>`),
    `<meta ${attr}="${key}" content="${escAttr(content)}" />`,
  );
}

/**
 * The home page's FAQPage lives in index.html. Size pages have their own FAQ,
 * and Google requires FAQ markup to match visible content — so drop the home
 * FAQ from the shared @graph on size pages.
 */
function withoutHomeFaq(html: string): string {
  return html.replace(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
    (whole, body: string) => {
      try {
        const data = JSON.parse(body);
        if (!Array.isArray(data["@graph"])) return whole;
        data["@graph"] = data["@graph"].filter((n: { "@type"?: string }) => n["@type"] !== "FAQPage");
        return `<script type="application/ld+json">${jsonForScript(data)}</script>`;
      } catch {
        return whole;
      }
    },
  );
}

function renderHead(html: string, seo: TentPageSeo, origin: string): string {
  const url = `${origin}${seo.path}`;
  let out = setTag(html, /<title>[\s\S]*?<\/title>/, `<title>${escText(seo.title)}</title>`);
  out = setMeta(out, "name", "description", seo.description);
  out = setMeta(out, "name", "keywords", seo.keywords);
  out = setMeta(out, "name", "robots", "index, follow, max-image-preview:large");
  out = setTag(out, /<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${escAttr(url)}" />`);
  out = setMeta(out, "property", "og:type", "product");
  out = setMeta(out, "property", "og:url", url);
  out = setMeta(out, "property", "og:title", seo.title);
  out = setMeta(out, "property", "og:description", seo.description);
  out = setMeta(out, "name", "twitter:title", seo.title);
  out = setMeta(out, "name", "twitter:description", seo.description);
  // Same id the storefront uses, so React replaces this block instead of duplicating it.
  return out.replace(
    "</head>",
    `    <script type="application/ld+json" id="ld-size">${jsonForScript(seo.jsonLd)}</script>\n  </head>`,
  );
}

/** Readable, link-rich copy of the page for crawlers and the first paint. */
function renderBody(seo: TentPageSeo): string {
  const own = seo.siblings.find((s) => s.active);
  const a = (path: string, text: string) => `<a href="${escAttr(path)}" style="color:#d9580a">${escText(text)}</a>`;
  const crumbs = seo.breadcrumbs
    .map((c, i) => (i === seo.breadcrumbs.length - 1 ? escText(c.name) : a(c.path, c.name)))
    .join(" › ");
  const priceBlock = own
    ? `<p style="font-size:28px;font-weight:700;margin:8px 0">${uah(own.price)}${own.available ? "" : " — немає в наявності"}</p><p>Ціна за весь тент, люверси й посилені кути включені.</p>`
    : `<ul>${seo.siblings.map((s) => `<li>${a(s.path, s.label)} — ${uah(s.price)}</li>`).join("")}</ul>`;
  const siblings = seo.siblings.filter((s) => !s.active);
  return `<main style="max-width:760px;margin:0 auto;padding:32px 16px;font-family:Inter,system-ui,sans-serif;color:#1f232b;line-height:1.55">
        <nav aria-label="Навігація" style="font-size:13px">${crumbs}</nav>
        <p style="font-size:12px;letter-spacing:.15em;text-transform:uppercase;margin-top:16px">${escText(seo.eyebrow)}</p>
        <h1 style="margin:4px 0">${escText(seo.h1.main)} ${escText(seo.h1.accent)}</h1>
        ${priceBlock}
        <p>${escText(seo.scene)}</p>
        ${seo.densityNote ? `<p>${escText(seo.densityNote)}</p>` : ""}
        <h2>Для чого підходить</h2>
        <ul>${seo.uses.map((u) => `<li>${escText(u)}</li>`).join("")}</ul>
        ${seo.tip ? `<p><strong>Порада:</strong> ${escText(seo.tip)}</p>` : ""}
        ${siblings.length ? `<h2>Інша щільність</h2><ul>${siblings.map((s) => `<li>${a(s.path, s.label)} — ${uah(s.price)}</li>`).join("")}</ul>` : ""}
        <h2>Питання й відповіді</h2>
        ${seo.faq.map((f) => `<h3 style="font-size:16px;margin-bottom:2px">${escText(f.q)}</h3><p style="margin-top:0">${escText(f.a)}</p>`).join("\n        ")}
        <h2>Сусідні розміри</h2>
        <ul>${seo.neighbours.map((n) => `<li>${a(n.path, `Тент ${n.label}`)}${n.price != null ? ` — ${uah(n.price)}` : ""}</li>`).join("")}</ul>
        <p>Доставка Новою Поштою по всій Україні. Оплата при отриманні або на картку. Телефон: <a href="tel:+380966076787">096 607 67 87</a>.</p>
      </main>`;
}

/**
 * Swap the #root placeholder for the page copy. #root is the last element in
 * <body> (Vite moves the module script into <head> on build, while the dev
 * template keeps it after #root), so match up to the last </div> before
 * </body> or a trailing <script>.
 */
function replaceRoot(html: string, inner: string): string {
  return html.replace(
    /<div id="root">[\s\S]*<\/div>(\s*(?:<script[\s\S]*?<\/script>\s*)*<\/body>)/,
    (_m, tail: string) => `<div id="root">\n      ${inner}\n    </div>${tail}`,
  );
}

export function tentPageHandler(indexHtml: string, originOf: (req: Request) => string) {
  const base = withoutHomeFaq(indexHtml);

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const slug = String(req.params.slug ?? "");
      const { sizes, densities } = await catalog();
      const resolved = resolveTentSlug(slug, sizes, densities);
      const origin = originOf(req);

      if (!resolved) {
        const html = setMeta(
          setTag(base, /<title>[\s\S]*?<\/title>/, "<title>Розмір не знайдено | Тенти PLANDEKA</title>"),
          "name",
          "robots",
          "noindex, follow",
        );
        res.status(404).type("text/html; charset=utf-8").send(html);
        return;
      }

      const { size, grams } = resolved;
      // Legacy "/tent/3x4?d=160" links (old Merchant feed, cart, shared links)
      // → the dedicated density page, so link equity is not split.
      const legacy = Number(req.query.d);
      if (grams == null && legacy && size.prices.some((p) => p.densityGrams === legacy)) {
        res.redirect(301, densityPath(size.width, size.length, legacy));
        return;
      }

      const seo = buildTentPageSeo({ size, sizes, densities, grams, origin });
      // One URL per page: "/tent/3x4/" → "/tent/3x4". Query strings (utm_*)
      // are left alone; canonical already points at the clean URL.
      if (req.path !== seo.path) {
        res.redirect(301, seo.path);
        return;
      }

      const html = replaceRoot(renderHead(base, seo, origin), renderBody(seo));
      res
        .type("text/html; charset=utf-8")
        .set("Cache-Control", "public, max-age=300")
        .send(html);
    } catch (err) {
      next(err);
    }
  };
}
