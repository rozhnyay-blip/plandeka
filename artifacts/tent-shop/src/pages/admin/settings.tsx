import { ExternalLink, FileSearch, Truck, RotateCcw } from 'lucide-react';
import { PageHead, Panel } from '@/components/admin/ui';
import { PaymentSettings } from '@/components/admin/payment-settings';

const policies = [
  {
    title: 'Доставка й оплата',
    text: 'Умови доставки Новою Поштою, оплати та підтвердження замовлення.',
    href: '/dostavka-i-oplata',
    icon: Truck,
    testId: 'link-settings-delivery-policy',
  },
  {
    title: 'Повернення й обмін',
    text: 'Строки, стан товару, оплата повернення та контакт для звернення.',
    href: '/povernennya',
    icon: RotateCcw,
    testId: 'link-settings-returns-policy',
  },
];

export default function AdminSettings() {
  return (
    <div className="space-y-4">
      <PageHead kicker="Магазин" title="Налаштування" />

      <Panel title="Оплата" hint="Реквізити для покупців, які обрали передоплату" i={0}>
        <PaymentSettings />
      </Panel>

      <Panel title="Інформація для покупців і Google" hint="Відкриті сторінки магазину з умовами замовлення" i={1}>
        <div className="grid gap-3 sm:grid-cols-2">
          {policies.map(({ title, text, href, icon: Icon, testId }) => (
            <a key={href} href={href} target="_blank" rel="noopener noreferrer" data-testid={testId}
              className="flex min-w-0 items-start gap-3 rounded-sm border-2 border-border bg-card p-4 transition hover:border-primary">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-secondary text-accent"><Icon className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 font-bold">{title}<ExternalLink className="h-3 w-3 opacity-50" /></span>
                <span className="mt-1 block text-sm text-muted-foreground">{text}</span>
              </span>
            </a>
          ))}
          <a href="/admin/seo" data-testid="link-settings-seo"
            className="flex min-w-0 items-start gap-3 rounded-sm border-2 border-border bg-card p-4 transition hover:border-primary">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-secondary text-accent"><FileSearch className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1 font-bold">SEO+ і Google<ExternalLink className="h-3 w-3 opacity-50" /></span>
              <span className="mt-1 block text-sm text-muted-foreground">Перевірка сайту, товарний фід, карта сайту та Google Merchant Center.</span>
            </span>
          </a>
        </div>
      </Panel>
    </div>
  );
}
