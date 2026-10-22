# Тенти PLANDEKA

Ukrainian-language online shop for grey Polish PLANDEKA tarps with eyelets: pick size + density, add to cart, order with Nova Poshta delivery.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string; `OWNER_EMAILS` — comma-separated owner emails allowed into the cabinet (set per environment)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- Storefront: `artifacts/tent-shop` (served at `/`), seller photos in `public/photos/`
- API contract: `lib/api-spec/openapi.yaml`; routes in `artifacts/api-server/src/routes/` (catalog, orders, track, admin/*)
- DB schema: `lib/db/src/schema/` (densities, tent_sizes, orders, inventory, visit_sessions, visit_events)
- Owner cabinet UI: `artifacts/tent-shop/src/pages/admin/` + `src/components/admin/`; visitor tracker: `src/lib/analytics.ts`

## Architecture decisions

- Prices are never stored per size: price = width × length × density price per m², rounded (server-side, `lib/pricing.ts`). Change prices by editing the `densities` table.
- Server recomputes order totals; client cart (localStorage) only sends sizeId/density/quantity.
- Order numbers are random `PL-XXXXXXXX` codes (not sequential) because the confirmation page exposes customer phone/address.
- Auth: Clerk, owner-only. Customers never sign in (guest checkout). "/" always shows the storefront even when signed in (intentional deviation from the Clerk skill's home-redirect rule). Owner = signed-in user with a verified email listed in `OWNER_EMAILS`; all `/api/admin/*` except `/admin/me` go through `requireOwner`.
- Analytics is first-party (own DB), anonymous: random visitorId in localStorage, session rotates after 30 min idle, no IPs stored, bots filtered by UA, owner's own visits not tracked while signed in.
- Stock: `inventory.stock_qty` null = not tracked (always on sale). Orders take stock at creation and record exactly what they took in `orders.stock_moves`; cancel returns that, un-cancel takes again (non-strict).

## Product

- Catalog: 14 sizes (2×3 to 15×20 m), densities 120 г/м² (26 грн/м²) and 160 г/м² (36 грн/м²)
- Cart, checkout (name, phone, city, Nova Poshta branch, COD or prepay), order confirmation page
- Owner cabinet at /admin: overview KPIs, orders (status, notes), stock + prices/costs, visitor analytics (sources, funnel, sizes, hours), live visitors and per-visit timelines
- Manual transfers: recipient details are edited in the expandable panel in admin orders. Disabled until the owner fills and enables them; buyers see details after prepay checkout. Full payment is manually confirmed via a separate paid/unpaid action, independent of fulfillment. Cancellation never initiates refunds.

## User preferences

- User writes in Ukrainian; all site text must be Ukrainian. Seller phone: 096 607 67 87. No emojis in UI.

## Gotchas

- After changing lib/db schema, run `pnpm run typecheck:libs` before typechecking api-server (stale lib declarations otherwise).
- `drizzle-kit push` can't answer rename prompts non-interactively; drop/rename columns with SQL first.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
