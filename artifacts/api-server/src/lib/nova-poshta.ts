type Row = Record<string, string>;
const cache = new Map<string, { until: number; rows: Row[] }>();
const pending = new Map<string, Promise<Row[]>>();

async function directory(method: string, properties: Record<string, unknown>): Promise<Row[]> {
  const response = await fetch("https://api.novaposhta.ua/v2.0/json/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ modelName: "Address", calledMethod: method, methodProperties: properties }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Nova Poshta HTTP ${response.status}`);
  const result = await response.json() as { success: boolean; data: Row[]; errors: string[]; info?: { totalCount: number } };
  if (!result.success || !Array.isArray(result.data)) throw new Error("Nova Poshta directory unavailable");
  return result.data;
}

function cached(key: string, load: () => Promise<Row[]>): Promise<Row[]> {
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return Promise.resolve(hit.rows);
  const flight = pending.get(key);
  if (flight) return flight;
  const job = load().then((rows) => {
    if (cache.size >= 250) cache.delete(cache.keys().next().value!);
    cache.set(key, { until: Date.now() + 60 * 60 * 1000, rows });
    return rows;
  }).finally(() => pending.delete(key));
  pending.set(key, job);
  return job;
}

export async function findCities(q: string) {
  const rows = await cached(`city:${q.toLowerCase()}`, () => directory("getCities", { FindByString: q, Limit: "50", Page: "1" }));
  return rows.map((r) => ({
    ref: r.Ref,
    label: `${r.Description}${r.AreaDescription ? ` · ${r.AreaDescription} обл.` : ""}`,
    value: r.Description,
  }));
}

export async function findBranches(cityRef: string, q: string) {
  const rows = await cached(`branches:${cityRef}`, async () => {
    const all: Row[] = [];
    // Fetch every page, including large cities with thousands of parcel lockers.
    for (let page = 1; page <= 50; page++) {
      const part = await directory("getWarehouses", { CityRef: cityRef, Language: "UA", Limit: "500", Page: String(page) });
      all.push(...part);
      if (part.length < 500) return all;
    }
    throw new Error("Nova Poshta directory too large");
  });
  const query = q.trim().toLocaleLowerCase("uk-UA").replace(/^№\s*/, "");
  return rows.filter((r) => (!r.WarehouseStatus || r.WarehouseStatus === "Working")
    && (!query || r.Description.toLocaleLowerCase("uk-UA").includes(query)))
    .sort((a, b) => Number(b.Number === query) - Number(a.Number === query) || Number(a.Number) - Number(b.Number))
    .slice(0, 100)
    .map((r) => ({ ref: r.Ref, label: r.Description, value: r.Description }));
}
