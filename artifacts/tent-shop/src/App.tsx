import { Suspense, lazy, useEffect, useRef, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ClerkProvider, SignIn, SignUp, useAuth, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import Home from '@/pages/home';
import Checkout from '@/pages/checkout';
import OrderPage from '@/pages/order';
import TentSizePage from '@/pages/tent-size';
import SeoLandingPage from '@/pages/seo-landing';
import UseCasePage from '@/pages/use-case';
import ReturnsPage, { RETURNS_PATH } from '@/pages/returns';
import DeliveryPaymentPage, { DELIVERY_PATH } from '@/pages/delivery-payment';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import { CartProvider } from '@/lib/cart';
import { setTrackingEnabled, track } from '@/lib/analytics';
import { applyRouteSeo } from '@/lib/seo';
import { ukUA } from '@clerk/localizations';
// The owner cabinet loads separately so shoppers don't download its code.
const AdminArea = lazy(() => import('@/pages/admin/area'));

const queryClient = new QueryClient();

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const clerkPubKey = clerkProxyUrl
  ? publishableKeyFromHost(
      window.location.hostname,
      import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
    )
  : import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || '/'
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: '#FA6A05',
    colorForeground: '#18202C',
    colorMutedForeground: '#4F5866',
    colorDanger: '#C42020',
    colorBackground: '#FBF8F2',
    colorInput: '#FDFBF6',
    colorInputForeground: '#18202C',
    colorNeutral: '#18202C',
    fontFamily: 'Manrope, sans-serif',
    borderRadius: '0.375rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-[#FBF8F2] rounded-md w-[440px] max-w-full overflow-hidden border-2 border-[#18202C] shadow-[8px_8px_0_0_#18202C]',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: "text-[#18202C] font-black text-2xl tracking-tight [font-family:'Unbounded',sans-serif]",
    headerSubtitle: 'text-[#4F5866] text-sm',
    socialButtonsBlockButtonText: 'text-[#18202C] font-semibold',
    formFieldLabel: 'text-[#18202C] font-bold text-sm',
    footerActionLink: 'text-[#D9580A] font-bold',
    footerActionText: 'text-[#4F5866]',
    dividerText: 'text-[#4F5866] text-xs uppercase tracking-widest',
    identityPreviewEditButton: 'text-[#D9580A]',
    formFieldSuccessText: 'text-[#1E7A4E]',
    alertText: 'text-[#18202C]',
    logoBox: 'h-12 justify-center',
    logoImage: 'h-12 w-12',
    socialButtonsBlockButton: 'border-2 border-[#C9C2B5] bg-[#FDFBF6] rounded-sm',
    formButtonPrimary: 'bg-[#FA6A05] text-[#FBF8F2] font-bold rounded-sm py-3 shadow-none normal-case text-base',
    formFieldInput: 'border-2 border-[#C9C2B5] bg-[#FDFBF6] rounded-sm py-2.5 focus:border-[#FA6A05]',
    footerAction: 'bg-[#EFE9DD] py-3 justify-center',
    dividerLine: 'bg-[#D6CFC2]',
    alert: 'bg-[#FCE9DC] border border-[#FA6A05]/40 rounded-sm',
    otpCodeFieldInput: 'border-2 border-[#C9C2B5] bg-[#FDFBF6] rounded-sm',
    formFieldRow: 'gap-3',
    main: 'gap-5',
  },
};

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-secondary text-secondary-foreground">
      <div className="tape h-1.5" />
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold opacity-80 hover:text-accent hover:opacity-100" data-testid="link-auth-back">
          <ArrowLeft className="h-4 w-4" /> До магазину
        </Link>
        <span className="font-display text-sm font-black tracking-wider">PLANDEKA · КАБІНЕТ</span>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pb-16">
        <p className="max-w-sm text-center text-sm opacity-70">Вхід лише для власника магазину. Покупцям реєстрація не потрібна — замовляйте без неї.</p>
        {children}
      </div>
    </div>
  );
}

function SignInPage() {
  return (
    <AuthFrame>
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} fallbackRedirectUrl={`${basePath}/admin`} forceRedirectUrl={`${basePath}/admin`} />
    </AuthFrame>
  );
}

function SignUpPage() {
  return (
    <AuthFrame>
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} fallbackRedirectUrl={`${basePath}/admin`} forceRedirectUrl={`${basePath}/admin`} />
    </AuthFrame>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

const PRIVATE_ROUTE = /^\/(admin|sign-in|sign-up)(\/|$)/;

function AnalyticsBridge() {
  const { isLoaded, isSignedIn } = useAuth();
  const [location] = useLocation();
  useEffect(() => applyRouteSeo(location), [location]);
  useEffect(() => {
    if (!isLoaded) return;
    const on = !isSignedIn && !PRIVATE_ROUTE.test(location);
    setTrackingEnabled(on);
    if (on) track('pageview');
  }, [isLoaded, isSignedIn, location]);
  return null;
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function Storefront() {
  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-clip">
      <SiteHeader />
      <main className="flex-1">
        <RoutedErrorBoundary>
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/tent/:slug" component={TentSizePage} />
            <Route path="/tenty-dlia/:slug" component={UseCasePage} />
            <Route path="/tenty/:slug" component={SeoLandingPage} />
            <Route path={RETURNS_PATH} component={ReturnsPage} />
            <Route path={DELIVERY_PATH} component={DeliveryPaymentPage} />
            <Route path="/checkout" component={Checkout} />
            <Route path="/order/:orderNumber" component={OrderPage} />
            <Route component={NotFound} />
          </Switch>
        </RoutedErrorBoundary>
      </main>
      <SiteFooter />
    </div>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        ...ukUA,
        formFieldInputPlaceholder__emailAddress: 'Введіть вашу ел. пошту',
        formFieldInputPlaceholder__emailAddress_username: 'Ел. пошта або імʼя користувача',
        formFieldInputPlaceholder__password: 'Введіть пароль',
        formFieldInputPlaceholder__firstName: 'Імʼя',
        formFieldInputPlaceholder__lastName: 'Прізвище',
        signIn: {
          ...ukUA.signIn,
          start: {
            ...ukUA.signIn?.start,
            title: 'Кабінет власника',
            subtitle: 'Увійдіть, щоб побачити замовлення, склад і відвідувачів',
          },
        },
        signUp: {
          ...ukUA.signUp,
          start: {
            ...ukUA.signUp?.start,
            title: 'Створити обліковий запис',
            subtitle: 'Лише для власника магазину PLANDEKA',
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <AnalyticsBridge />
        <TooltipProvider>
          <CartProvider>
            <Switch>
              <Route path="/sign-in/*?" component={SignInPage} />
              <Route path="/sign-up/*?" component={SignUpPage} />
              <Route path="/admin/*?">
                <Suspense fallback={<div className="min-h-[100dvh] bg-background" />}>
                  <AdminArea />
                </Suspense>
              </Route>
              <Route component={Storefront} />
            </Switch>
            <Toaster />
          </CartProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
