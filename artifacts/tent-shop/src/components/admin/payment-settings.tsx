import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  useGetAdminPaymentDetails, useUpdateAdminPaymentDetails,
  getGetAdminPaymentDetailsQueryKey, getGetPaymentDetailsQueryKey, type PaymentDetails,
} from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { ErrorBox } from './ui';

function SettingsForm({ details }: { details: PaymentDetails }) {
  const [draft, setDraft] = useState(details);
  const [error, setError] = useState('');
  const update = useUpdateAdminPaymentDetails();
  const qc = useQueryClient();
  const { toast } = useToast();
  const dirty = JSON.stringify(draft) !== JSON.stringify(details);
  const field = 'mt-1 w-full rounded-sm border-2 border-input bg-background px-3 py-2.5 text-base outline-none focus:border-primary';
  return (
    <form onSubmit={(e) => {
      e.preventDefault(); setError('');
      update.mutate({ data: draft }, {
        onSuccess: (saved) => {
          setDraft(saved);
          qc.setQueryData(getGetAdminPaymentDetailsQueryKey(), saved);
          void qc.invalidateQueries({ queryKey: getGetPaymentDetailsQueryKey() });
          toast({ title: 'Реквізити збережено', description: saved.enabled ? 'Покупці побачать їх після замовлення з передоплатою.' : 'Показ реквізитів вимкнено.' });
        },
        onError: (err) => setError((err as { data?: { error?: string } }).data?.error || 'Не вдалося зберегти реквізити. Спробуйте ще раз.'),
      });
    }} className="mt-4 space-y-4" data-testid="form-payment-settings">
      <p className="text-sm text-muted-foreground">Ці реквізити будуть видимі покупцеві після замовлення з передоплатою. Вказуйте лише дані отримувача — ніколи не вводьте CVV, PIN, паролі чи коди банку.</p>
      <label className="flex items-center gap-3 text-sm font-bold">
        <input type="checkbox" checked={draft.enabled} onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
          data-testid="input-payment-enabled" className="h-5 w-5 accent-primary" />
        Показувати реквізити покупцям
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-bold">Ім’я отримувача
          <input value={draft.recipient} maxLength={120} required={draft.enabled}
            onChange={(e) => setDraft({ ...draft, recipient: e.target.value })} className={field} data-testid="input-payment-recipient" />
        </label>
        <label className="text-sm font-bold">IBAN або номер картки
          <input value={draft.account} maxLength={40} required={draft.enabled} autoComplete="off" spellCheck={false}
            onChange={(e) => setDraft({ ...draft, account: e.target.value })} placeholder="UA… або 16 цифр картки"
            className={`${field} font-num`} data-testid="input-payment-account" />
        </label>
        <label className="text-sm font-bold">Назва банку (необов’язково)
          <input value={draft.bank} maxLength={120} onChange={(e) => setDraft({ ...draft, bank: e.target.value })}
            className={field} data-testid="input-payment-bank" />
        </label>
        <label className="text-sm font-bold">Інструкція покупцеві (необов’язково)
          <textarea value={draft.instructions} maxLength={1000} rows={2} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })}
            className={field} data-testid="input-payment-instructions" />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">Сайт не списує гроші й не перевіряє переказ. Позначайте «Оплачено» лише після перевірки повної суми у своєму банку.</p>
      {error && <p role="alert" className="text-sm font-bold text-destructive">{error}</p>}
      <button type="submit" disabled={!dirty || update.isPending} data-testid="button-save-payment-details"
        className="rounded-sm bg-primary px-5 py-3 text-sm font-bold text-primary-foreground disabled:opacity-40">
        {update.isPending ? 'Зберігаємо…' : 'Зберегти реквізити'}
      </button>
    </form>
  );
}

export function PaymentSettings() {
  const query = useGetAdminPaymentDetails({ query: { queryKey: getGetAdminPaymentDetailsQueryKey(), staleTime: 30000 } });
  return (
    <details className="mb-5 rounded-sm border-2 border-border bg-card p-4" data-testid="payment-settings">
      <summary className="cursor-pointer text-sm font-bold">Реквізити для передоплати {query.data?.enabled ? '· увімкнено' : '· не показуються'}</summary>
      {query.isLoading ? <p className="mt-3 text-sm">Завантажуємо…</p>
        : query.isError ? <ErrorBox onRetry={() => query.refetch()} />
        : query.data && <SettingsForm key={JSON.stringify(query.data)} details={query.data} />}
    </details>
  );
}
