---
name: SEO setup
description: Where the shop's search setup depends on the production URL and live prices
---
Canonical, Open Graph, structured data, robots.txt and sitemap.xml use the absolute published URL. Static FAQ markup must match the visible FAQ; Product price range is built from the live catalog in the browser, not hardcoded.

**Why:** the owner wants Google searches like "тент брезент" to find the shop; stale prices in markup can cause Google warnings.

**How to apply:** if the owner connects a custom domain, replace the published URL in index.html, robots.txt and sitemap.xml. When FAQ text changes, update the matching static FAQ markup. Keep checkout, order and cabinet pages out of search.
