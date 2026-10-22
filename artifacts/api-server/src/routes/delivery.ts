import { Router, type IRouter } from "express";
import { SearchDeliveryCitiesQueryParams, SearchDeliveryCitiesResponse, SearchDeliveryBranchesQueryParams, SearchDeliveryBranchesResponse } from "@workspace/api-zod";
import { findCities, findBranches } from "../lib/nova-poshta";

const router: IRouter = Router();
router.get("/delivery/cities", async (req, res): Promise<void> => {
  const parsed = SearchDeliveryCitiesQueryParams.safeParse(req.query);
  if (!parsed.success) { res.status(400).json({ error: "Введіть хоча б 2 літери міста." }); return; }
  try {
    res.json(SearchDeliveryCitiesResponse.parse(await findCities(parsed.data.q.trim())));
  } catch (err) {
    req.log.warn({ err }, "Nova Poshta city lookup failed");
    res.status(502).json({ error: "Довідник Нової пошти тимчасово недоступний. Спробуйте ще раз." });
  }
});
router.get("/delivery/branches", async (req, res): Promise<void> => {
  const parsed = SearchDeliveryBranchesQueryParams.safeParse(req.query);
  if (!parsed.success) { res.status(400).json({ error: "Спершу оберіть місто зі списку." }); return; }
  try {
    res.json(SearchDeliveryBranchesResponse.parse(await findBranches(parsed.data.cityRef, parsed.data.q ?? "")));
  } catch (err) {
    req.log.warn({ err }, "Nova Poshta branch lookup failed");
    res.status(502).json({ error: "Не вдалося завантажити відділення. Спробуйте ще раз." });
  }
});
export default router;
