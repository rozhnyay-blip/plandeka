import { eq } from "drizzle-orm";
import { db, seoPagesTable, type SeoPage } from "@workspace/db";

const MAP: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ie", ж: "zh", з: "z", и: "y", і: "i", ї: "i", й: "i",
  к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch",
  ш: "sh", щ: "shch", ь: "", ю: "iu", я: "ia", ы: "y", э: "e", ё: "e", ъ: "", "'": "", "’": "", "ʼ": "",
};

/** Latin URL slug from a Ukrainian title: «Тент для сіна» → "tent-dlia-sina". */
export function slugify(title: string) {
  const latin = [...title.toLowerCase()].map((c) => MAP[c] ?? c).join("");
  return latin.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "storinka";
}

/** First free slug ("tent-dlia-sina", "-2", "-3"…), ignoring the page being edited. */
export async function uniqueSlug(title: string, exceptId?: number) {
  const base = slugify(title);
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const [hit] = await db.select({ id: seoPagesTable.id }).from(seoPagesTable).where(eq(seoPagesTable.slug, slug));
    if (!hit || hit.id === exceptId) return slug;
  }
}

export const serializePage = (p: SeoPage) => ({ ...p, createdAt: p.createdAt.toISOString() });
