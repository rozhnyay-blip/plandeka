# Тенти PLANDEKA

Ukrainian-language online shop for grey Polish PLANDEKA tarps with eyelets: pick size + density, add to cart, order with Nova Poshta delivery.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- Storefront: `artifacts/tent-shop` (served at `/`), seller photos in `public/photos/`
- API contract: `lib/api-spec/openapi.yaml`; routes in `artifacts/api-server/src/routes/` (catalog, orders)
- DB schema: `lib/db/src/schema/` (densities, tent_sizes, orders)

## Architecture decisions

- Prices are never stored per size: price = width × length × density price per m², rounded (server-side, `lib/pricing.ts`). Change prices by editing the `densities` table.
- Server recomputes order totals; client cart (localStorage) only sends sizeId/density/quantity.
- Order numbers are random `PL-XXXXXXXX` codes (not sequential) because the confirmation page exposes customer phone/address.

## Product

- Catalog: 14 sizes (2×3 to 15×20 m), densities 120 г/м² (26 грн/м²) and 160 г/м² (36 грн/м²)
- Cart, checkout (name, phone, city, Nova Poshta branch, COD or prepay), order confirmation page
- No admin view of orders yet; orders live in the `orders` table

## User preferences

- User writes in Ukrainian; all site text must be Ukrainian. No seller phone number known yet — don't invent one.

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
