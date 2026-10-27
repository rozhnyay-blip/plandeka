import { Router, type IRouter } from "express";
import healthRouter from "./health";
import catalogRouter from "./catalog";
import ordersRouter from "./orders";
import trackRouter from "./track";
import adminRouter from "./admin";
import deliveryRouter from "./delivery";
import paymentDetailsRouter from "./payment-details";
import seoRouter from "./seo";

const router: IRouter = Router();

router.use(healthRouter);
router.use(catalogRouter);
router.use(ordersRouter);
router.use(trackRouter);
router.use(adminRouter);
router.use(deliveryRouter);
router.use(paymentDetailsRouter);
router.use(seoRouter);

export default router;
