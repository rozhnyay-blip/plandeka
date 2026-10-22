import { db, paymentSettingsTable } from "@workspace/db";
import { GetPaymentDetailsResponse } from "@workspace/api-zod";

export const emptyPaymentDetails = { enabled: false, recipient: "", account: "", bank: "", instructions: "" };

export async function paymentDetails() {
  const [row] = await db.select().from(paymentSettingsTable).limit(1);
  return GetPaymentDetailsResponse.parse(row ?? emptyPaymentDetails);
}

/** Catch common transcription errors before public recipient details go live. */
export function validTransferAccount(account: string): boolean {
  if (/^\d{16}$/.test(account)) {
    let sum = 0;
    for (let i = 0; i < account.length; i++) {
      let n = Number(account[i]);
      if (i % 2 === 0) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
    }
    return !/^0+$/.test(account) && sum % 10 === 0;
  }
  if (!/^UA\d{27}$/.test(account)) return false;
  const rearranged = account.slice(4) + "3010" + account.slice(2, 4);
  let remainder = 0;
  for (const digit of rearranged) remainder = (remainder * 10 + Number(digit)) % 97;
  return remainder === 1;
}
