import { type ReactNode } from 'react';
import { Link, Redirect, useLocation } from 'wouter';
import { useAuth, useClerk } from '@clerk/react';
import { useGetAdminMe, getGetAdminMeQueryKey, useGetAdminLive, getGetAdminLiveQueryKey } from '@workspace/api-client-react';
import { BarChart3, Gauge, LogOut, Package, ReceiptText, Rocket, Settings, Store, Users, ShieldX } from 'lucide-react';
import { Skel } from './ui';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

const NAV = [
  { href: '/admin', label: 'Огляд', short: 'Огляд', icon: Gauge },
  { href: '/admin/orders', label: 'Замовлення', short: 'Замовл.', icon: ReceiptText },
  { href: '/admin/inventory', label: 'Склад і ціни', short: 'Склад', icon: Package },
  { href: '/admin/analytics', label: 'Відвідувачі', short: 'Аналіт.', icon: BarChart3 },
  { href: '/admin/visitors', label: 'Хто на сайті', short: 'Онлайн', icon: Users },
  { href: '/admin/seo', label: 'SEO+', short: 'SEO+', icon: Rocket },
  { href: '/admin/settings', label: 'Налаштування', short: 'Налашт.', icon: Settings },
];
const MOBILE_NAV = NAV.filter(({ href }) => href !== '/admin/settings');

function statusOf(e: unknown) {
  return (e as { status?: number } | null)?.status;
}

function useSignOut() {
  const { signOut } = useClerk();
  return () => signOut({ redirectUrl: basePath || '/' });
}

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-2.5" data-testid="link-admin-home">
      <span className="grid h-9 w-9 place-items-center rounded-sm bg-primary"><span className="eyelet" /></span>
      <span className="leading-none">
        <span className="block text-[10px] font-bold uppercase tracking-[0.25em] text-accent">Кабінет</span>
        <span className="font-display text-lg font-black">PLANDEKA</span>
      </span>
    </Link>
  );
}

function LiveBadge() {
  const live = useGetAdminLive({ query: { queryKey: getGetAdminLiveQueryKey(), refetchInterval: 10000 } });
  const n = live.data?.length ?? 0;
  return (
    <Link href="/admin/visitors" data-testid="link-live-badge" className="flex items-center gap-2 rounded-sm border border-secondary-foreground/20 px-2.5 py-1.5 text-xs font-bold transition hover:border-accent">
      <span className={`live-dot ${n ? '' : 'off'}`} />
      <span className="font-num">{n}</span>
      <span className="opacity-70">на сайті</span>
    </Link>
  );
}

function Frame({ email, children }: { email: string | null; children: ReactNode }) {
  const [loc] = useLocation();
  const signOut = useSignOut();
  const active = (h: string) => (h === '/admin' ? loc === '/admin' || loc === '/admin/' : loc.startsWith(h));
  return (
    <div className="min-h-[100dvh] bg-background md:grid md:grid-cols-[236px_1fr]">
      <aside className="sticky top-0 hidden h-[100dvh] flex-col bg-secondary text-secondary-foreground md:flex">
        <div className="tape h-1.5" />
        <div className="p-5"><Brand /></div>
        <div className="px-5"><LiveBadge /></div>
        <nav className="mt-6 flex-1 space-y-0.5 px-3">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              data-testid={`nav-${href.split('/').pop()}`}
              className={`flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm font-semibold transition ${active(href) ? 'bg-primary text-primary-foreground' : 'opacity-75 hover:bg-secondary-foreground/10 hover:opacity-100'}`}
            >
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
        </nav>
        <div className="space-y-2 border-t border-secondary-foreground/15 p-4 text-sm">
          <Link href="/" className="flex items-center gap-2 font-semibold opacity-80 hover:text-accent hover:opacity-100" data-testid="link-to-shop">
            <Store className="h-4 w-4" /> До магазину
          </Link>
          <p className="truncate text-xs opacity-55" data-testid="text-owner-email">{email}</p>
          <button onClick={signOut} data-testid="button-sign-out" className="flex items-center gap-2 text-xs font-bold opacity-70 hover:text-accent hover:opacity-100">
            <LogOut className="h-3.5 w-3.5" /> Вийти
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-40 bg-secondary text-secondary-foreground md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Brand />
          <div className="flex items-center gap-2">
            <LiveBadge />
            <Link href="/admin/settings" aria-label="Налаштування" title="Налаштування" className={`p-2 transition ${active('/admin/settings') ? 'text-accent' : 'opacity-80'}`} data-testid="link-admin-settings-mobile"><Settings className="h-4 w-4" /></Link>
            <Link href="/" aria-label="До магазину" className="p-2 opacity-80" data-testid="link-to-shop-mobile"><Store className="h-4 w-4" /></Link>
            <button onClick={signOut} aria-label="Вийти" className="p-2 opacity-80" data-testid="button-sign-out-mobile"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="tape h-1" />
      </header>

      <main className="min-w-0 px-4 pb-28 pt-6 sm:px-6 md:pb-12 lg:px-8">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t-2 border-secondary bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        {MOBILE_NAV.map(({ href, short, icon: Icon }) => (
          <Link key={href} href={href} data-testid={`tab-${href.split('/').pop()}`} className={`flex flex-col items-center gap-0.5 py-2 text-[10.5px] font-bold ${active(href) ? 'text-primary' : 'text-muted-foreground'}`}>
            <Icon className="h-5 w-5" /> {short}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function NoAccess({ email }: { email: string | null }) {
  const signOut = useSignOut();
  return (
    <div className="flex min-h-[100dvh] flex-col bg-secondary text-secondary-foreground">
      <div className="tape h-1.5" />
      <div className="flex flex-1 items-center justify-center px-4">
        <div className="rise w-full max-w-md rounded-sm border-2 border-secondary-foreground/20 p-8 text-center">
          <ShieldX className="mx-auto h-10 w-10 text-accent" />
          <h1 className="font-display mt-5 text-3xl font-black">Немає доступу</h1>
          <p className="mt-3 opacity-75">Кабінет доступний лише власнику магазину PLANDEKA. Ви увійшли як:</p>
          <p className="font-num mt-2 break-all text-accent" data-testid="text-denied-email">{email ?? 'невідомий обліковий запис'}</p>
          <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button onClick={signOut} data-testid="button-denied-sign-out" className="rounded-sm bg-primary px-5 py-3 font-bold text-primary-foreground">Вийти</button>
            <Link href="/" className="rounded-sm border border-secondary-foreground/30 px-5 py-3 font-semibold" data-testid="link-denied-shop">До магазину</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div className="min-h-[100dvh] bg-background md:grid md:grid-cols-[236px_1fr]">
      <div className="hidden bg-secondary md:block" />
      <div className="space-y-4 p-6">
        <Skel className="h-10 w-64" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skel key={i} className="h-24" />)}</div>
        <Skel className="h-72" />
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const me = useGetAdminMe({ query: { queryKey: getGetAdminMeQueryKey(), enabled: !!isSignedIn, retry: false } });

  if (!isLoaded) return <Loading />;
  if (!isSignedIn) return <Redirect to="/sign-in" />;
  if (me.isLoading) return <Loading />;
  const st = statusOf(me.error);
  if (st === 401) return <Redirect to="/sign-in" />;
  if (st === 403 || (me.data && !me.data.isOwner)) return <NoAccess email={me.data?.email ?? null} />;
  if (me.isError || !me.data) {
    return (
      <div className="grid min-h-[100dvh] place-items-center px-4 text-center">
        <div>
          <p className="font-display text-2xl font-black">Кабінет не відповідає</p>
          <button onClick={() => me.refetch()} className="mt-4 rounded-sm bg-secondary px-5 py-3 font-bold text-secondary-foreground" data-testid="button-retry-me">Спробувати ще</button>
        </div>
      </div>
    );
  }
  return <Frame email={me.data.email}>{children}</Frame>;
}
