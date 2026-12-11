import { Router, type IRouter, type Request } from "express";
import { eq } from "drizzle-orm";
import { db, seoPagesTable } from "@workspace/db";
import { GetSeoPageResponse } from "@workspace/api-zod";
import { loadCatalog } from "./catalog";
import { serializePage } from "../lib/seo-pages";
import { densityLabel, densityPath, sizePath, sizeSlug } from "@workspace/seo-content";

/**
 * Search-engine endpoints built from the live catalog, so every active size
 * gets its own indexed page and Google Shopping always sees current prices.
 */
const router: IRouter = Router();

const PHOTOS = ["IMG_9193.jpeg", "IMG_9156.jpeg", "IMG_9192.jpeg", "IMG_9202.jpeg"];

const human = (n: number) => String(n).replace(".", ",");

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

function originOf(req: Request) {
  const configured = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  return configured || `${req.protocol}://${req.get("host")}`;
}

router.get("/sitemap.xml", async (req, res): Promise<void> => {
  const origin = originOf(req);
  const { sizes } = await loadCatalog();
  const pages = await db.select().from(seoPagesTable);
  const image = `    <image:image><image:loc>${origin}/photos/IMG_9193.jpeg</image:loc></image:image>`;
  const urls = [
    `  <url>
    <loc>${origin}/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
${PHOTOS.map((p) => `    <image:image><image:loc>${origin}/photos/${p}</image:loc></image:image>`).join("\n")}
  </url>`,
    ...["/dostavka-i-oplata", "/povernennya"].map(
      (path) => `  <url>
    <loc>${origin}${path}</loc>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>`,
    ),
    ...["prychepa", "drov", "sina", "navisu"].map(
      (slug) => `  <url>
    <loc>${origin}/tenty-dlia/${slug}</loc>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`,
    ),
    ...sizes.map(
      (s) => `  <url>
    <loc>${origin}${sizePath(s.width, s.length)}</loc>
    <changefreq>weekly</changefreq>
    <priority>${s.popular ? "0.9" : "0.8"}</priority>
${image}
  </url>`,
    ),
    // One page per size × density (/tent/3x4-120, /tent/3x4-160).
    ...sizes.flatMap((s) =>
      s.prices.map(
        (p) => `  <url>
    <loc>${origin}${densityPath(s.width, s.length, p.densityGrams)}</loc>
    <changefreq>weekly</changefreq>
    <priority>${s.popular ? "0.8" : "0.7"}</priority>
${image}
  </url>`,
      ),
    ),
    ...pages.map(
      (p) => `  <url>
    <loc>${origin}/tenty/${p.slug}</loc>
    <lastmod>${p.createdAt.toISOString().slice(0, 10)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`,
    ),
  ];
  res
    .type("application/xml")
    .set("Cache-Control", "public, max-age=3600")
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join("\n")}
</urlset>
`,
    );
});

/** Google Merchant Center product feed (RSS 2.0) — one item per size × density. */
router.get("/merchant-feed.xml", async (req, res): Promise<void> => {
  const origin = originOf(req);
  const { sizes, densities } = await loadCatalog();
  const items = sizes.flatMap((s) =>
    s.prices.map((p) => {
      const d = densities.find((x) => x.grams === p.densityGrams);
      const slug = sizeSlug(s.width, s.length);
      const dims = `${human(s.width)}×${human(s.length)} м`;
      const weightKg = Math.round(((s.area * p.densityGrams) / 1000) * 10) / 10;
      const strong = densityLabel(p.densityGrams, densities) === "посилений";
      const title = `${strong ? "Посилений тент" : "Тент"} брезент ${dims}, ${p.densityGrams} г/м² — сірий, з люверсами, PLANDEKA`;
      const description = `Сірий тент (брезент) PLANDEKA ${dims}, площа ${human(s.area)} м², щільність ${p.densityGrams} г/м²${d ? ` («${d.title}»)` : ""}. Металеві люверси по периметру приблизно кожен метр, посилені кути, не пропускає воду. Тканий армований поліетилен (тентове полотно), новий, з Польщі. Для накриття дров, сіна, авто, причепа або як навіс. Доставка Новою Поштою по Україні, оплата при отриманні.`;
      return `    <item>
      <g:id>PLD-${slug}-${p.densityGrams}</g:id>
      <g:item_group_id>PLD-${slug}</g:item_group_id>
      <g:title>${esc(title)}</g:title>
      <g:description>${esc(description)}</g:description>
      <g:link>${origin}${densityPath(s.width, s.length, p.densityGrams)}</g:link>
      <g:image_link>${origin}/photos/IMG_9193.jpeg</g:image_link>
${PHOTOS.slice(1).map((ph) => `      <g:additional_image_link>${origin}/photos/${ph}</g:additional_image_link>`).join("\n")}
      <g:availability>${p.available ? "in_stock" : "out_of_stock"}</g:availability>
      <g:price>${p.price.toFixed(2)} UAH</g:price>
      <g:condition>new</g:condition>
      <g:brand>PLANDEKA</g:brand>
      <g:identifier_exists>no</g:identifier_exists>
      <g:size>${esc(dims)}</g:size>
      <g:color>сірий</g:color>
      <g:material>армований поліетилен ${p.densityGrams} г/м²</g:material>
      <g:shipping_weight>${weightKg} kg</g:shipping_weight>
      <g:product_type>Тенти та брезенти &gt; Тенти з люверсами</g:product_type>
    </item>`;
    }),
  );
  res
    .type("application/xml")
    .set("Cache-Control", "public, max-age=3600")
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Тенти PLANDEKA</title>
    <link>${origin}/</link>
    <description>Тенти (брезенти) PLANDEKA з люверсами — ціни та наявність</description>
${items.join("\n")}
  </channel>
</rss>
`,
    );
});

router.get("/pages/:slug", async (req, res): Promise<void> => {
  const [row] = await db.select().from(seoPagesTable).where(eq(seoPagesTable.slug, String(req.params.slug)));
  if (!row) { res.status(404).json({ error: "Сторінку не знайдено." }); return; }
  res.set("Cache-Control", "public, max-age=60");
  res.json(GetSeoPageResponse.parse(serializePage(row)));
});

export default router;
