import { Router, type IRouter } from "express";
import { GetAdminMeResponse } from "@workspace/api-zod";
import { getUserId, requireOwner, resolveOwner } from "../../middlewares/requireOwner";
import ordersRouter from "./orders";
import inventoryRouter from "./inventory";
import overviewRouter from "./overview";
import analyticsRouter from "./analytics";
import visitsRouter from "./visits";
import paymentDetailsRouter from "./payment-details";
import seoPagesRouter from "./seo-pages";

const router: IRouter = Router();

// Any signed-in user may ask whether they are the owner.
router.get("/admin/me", async (req, res): Promise<void> => {
  const userId = getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Потрібно увійти." });
    return;
  }
  const { email, isOwner } = await resolveOwner(userId);
  res.json(GetAdminMeResponse.parse({ email, isOwner }));
});

// Everything else under /admin is owner-only.
router.use("/admin", requireOwner);
router.use(ordersRouter);
router.use(inventoryRouter);
router.use(overviewRouter);
router.use(analyticsRouter);
router.use(visitsRouter);
router.use(paymentDetailsRouter);
router.use(seoPagesRouter);

export default router;
