import { Router, type IRouter } from "express";
import { desc, eq, inArray } from "drizzle-orm";
import { db, seoPagesTable, tentSizesTable } from "@workspace/db";
import {
  CreateAdminSeoPageBody, CreateAdminSeoPageResponse, ListAdminSeoPagesResponse,
  UpdateAdminSeoPageBody, UpdateAdminSeoPageResponse,
} from "@workspace/api-zod";
import { serializePage, uniqueSlug } from "../../lib/seo-pages";

const router: IRouter = Router();

async function clean(input: { title: string; intro: string; sizeIds: number[] }) {
  const ids = [...new Set(input.sizeIds)];
  const found = await db.select({ id: tentSizesTable.id }).from(tentSizesTable).where(inArray(tentSizesTable.id, ids));
  if (found.length !== ids.length) return null;
  return { title: input.title.trim().replace(/\s+/g, " "), intro: input.intro.trim(), sizeIds: ids };
}

router.get("/admin/seo-pages", async (_req, res): Promise<void> => {
  const rows = await db.select().from(seoPagesTable).orderBy(desc(seoPagesTable.createdAt));
  res.set("Cache-Control", "no-store");
  res.json(ListAdminSeoPagesResponse.parse(rows.map(serializePage)));
});

router.post("/admin/seo-pages", async (req, res): Promise<void> => {
  const parsed = CreateAdminSeoPageBody.safeParse(req.body);
  const data = parsed.success ? await clean(parsed.data) : null;
  if (!data || data.title.length < 3) { res.status(400).json({ error: "Вкажіть назву (від 3 символів) і хоча б один розмір." }); return; }
  const [row] = await db.insert(seoPagesTable).values({ ...data, slug: await uniqueSlug(data.title) }).returning();
  req.log.info({ slug: row.slug }, "SEO page created");
  res.status(201).json(CreateAdminSeoPageResponse.parse(serializePage(row)));
});

router.put("/admin/seo-pages/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const parsed = UpdateAdminSeoPageBody.safeParse(req.body);
  const data = parsed.success ? await clean(parsed.data) : null;
  if (!data || data.title.length < 3) { res.status(400).json({ error: "Вкажіть назву (від 3 символів) і хоча б один розмір." }); return; }
  const [cur] = await db.select().from(seoPagesTable).where(eq(seoPagesTable.id, id));
  if (!cur) { res.status(404).json({ error: "Сторінку не знайдено." }); return; }
  // Keep the address stable once Google knows it, unless the title really changed.
  const slug = cur.title === data.title ? cur.slug : await uniqueSlug(data.title, id);
  const [row] = await db.update(seoPagesTable).set({ ...data, slug }).where(eq(seoPagesTable.id, id)).returning();
  res.json(UpdateAdminSeoPageResponse.parse(serializePage(row)));
});

router.delete("/admin/seo-pages/:id", async (req, res): Promise<void> => {
  await db.delete(seoPagesTable).where(eq(seoPagesTable.id, Number(req.params.id)));
  res.status(204).end();
});

export default router;
