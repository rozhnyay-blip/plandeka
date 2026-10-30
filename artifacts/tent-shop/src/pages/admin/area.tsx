import { Route, Switch, useLocation } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { AdminShell } from '@/components/admin/shell';
import NotFound from '@/pages/not-found';
import AdminOverview from '@/pages/admin/overview';
import AdminOrders from '@/pages/admin/orders';
import AdminInventory from '@/pages/admin/inventory';
import AdminAnalytics from '@/pages/admin/analytics';
import AdminVisitors from '@/pages/admin/visitors';
import AdminSeo from '@/pages/admin/seo';
import AdminSettings from '@/pages/admin/settings';

export default function AdminArea() {
  const [location] = useLocation();
  return (
    <AdminShell>
      <ErrorBoundary resetKey={location}>
        <Switch>
          <Route path="/admin" component={AdminOverview} />
          <Route path="/admin/orders" component={AdminOrders} />
          <Route path="/admin/inventory" component={AdminInventory} />
          <Route path="/admin/analytics" component={AdminAnalytics} />
          <Route path="/admin/visitors" component={AdminVisitors} />
          <Route path="/admin/seo" component={AdminSeo} />
          <Route path="/admin/settings" component={AdminSettings} />
          <Route component={NotFound} />
        </Switch>
      </ErrorBoundary>
    </AdminShell>
  );
}
