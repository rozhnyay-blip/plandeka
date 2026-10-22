import { Router, type IRouter } from "express";
import { db, paymentSettingsTable } from "@workspace/db";
import { GetAdminPaymentDetailsResponse, UpdateAdminPaymentDetailsBody, UpdateAdminPaymentDetailsResponse } from "@workspace/api-zod";
import { paymentDetails, validTransferAccount } from "../../lib/payment-details";

const router: IRouter = Router();
router.get("/admin/payment-details", async (_req, res): Promise<void> => {
  res.set("Cache-Control", "no-store");
  res.json(GetAdminPaymentDetailsResponse.parse(await paymentDetails()));
});
router.put("/admin/payment-details", async (req, res): Promise<void> => {
  const parsed = UpdateAdminPaymentDetailsBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Перевірте реквізити та довжину полів." }); return; }
  const input = parsed.data;
  const data = {
    ...input,
    recipient: input.recipient.trim(),
    account: input.account.replace(/\s/g, "").toUpperCase(),
    bank: input.bank.trim(),
    instructions: input.instructions.trim(),
  };
  if ((data.enabled || data.account) && !validTransferAccount(data.account)) {
    res.status(400).json({ error: "Перевірте номер картки (16 цифр) або український IBAN (UA та 27 цифр). Контрольна сума не збігається." }); return;
  }
  if (data.enabled && data.recipient.length < 2) {
    res.status(400).json({ error: "Вкажіть ім’я отримувача перед увімкненням реквізитів." }); return;
  }
  const [row] = await db.insert(paymentSettingsTable).values({ id: 1, ...data })
    .onConflictDoUpdate({ target: paymentSettingsTable.id, set: data }).returning();
  // Never log bank-account details or recipient names.
  req.log.info({ enabled: data.enabled }, "Manual payment settings updated");
  res.json(UpdateAdminPaymentDetailsResponse.parse(row));
});
export default router;
