---
name: SEO setup
description: Where the shop's search setup depends on the production URL and live prices
---
Canonical, Open Graph, structured data, robots.txt and sitemap.xml use the absolute published URL. Static FAQ markup must match the visible FAQ; Product price range is built from the live catalog in the browser, not hardcoded.

**Why:** the owner wants Google searches like "тент брезент" to find the shop; stale prices in markup can cause Google warnings.

**How to apply:** if the owner connects a custom domain, replace the published URL in index.html, robots.txt and sitemap.xml. When FAQ text changes, update the matching static FAQ markup. Keep checkout, order and cabinet pages out of search.

## Size pages, sitemap, Merchant feed
- Every active size has its own indexable page; the slug rule is duplicated in the storefront and the API and must stay identical (dot → dash, so the SPA rewrite never sees a file extension).
- public/sitemap.xml is only a sitemap index pointing at the live API sitemap — do not turn it back into a static list (new sizes would be missed).
- The Merchant feed is built from the live catalog (one item per size × density); prices/stock edited in the cabinet flow to Google automatically.
**Why:** owner wanted search coverage for queries like «тент 6х10» without maintaining files by hand.
- Owner can create query landing pages ("Створити посилання" in SEO+) at /tenty/<slug>; slug is Latin transliteration and stays fixed while the title is unchanged, so Google-known URLs don't break.
- "Посилання" in this owner's requests meant pages/URLs on the site (shown with a count), not ad tracking links.
- Second Google account (for a separate Merchant Center) verifies via public/google1daafd1981e970d8.html — never delete it, nor the existing google-site-verification meta. **Why:** one Google login allows only one Merchant Center and the owner already uses theirs for another shop.
- Owner targets Ukraine only and wants these search words covered: тент, брезент, накриття, тентове полотно, сіра плівка («пльонка»), навіс. Use them in visible text, not hidden keyword stuffing.
