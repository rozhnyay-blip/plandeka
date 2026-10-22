import { Router, type IRouter } from "express";
import { emptyPaymentDetails, paymentDetails } from "../lib/payment-details";
const router: IRouter = Router();
router.get("/payment-details", async (_req, res): Promise<void> => {
  const details = await paymentDetails();
  res.set("Cache-Control", "no-store");
  res.json(details.enabled ? details : emptyPaymentDetails);
});
export default router;
