import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import CatalogPage from '@/pages/catalog';
import ItemPage from '@/pages/item';
import ContributePage from '@/pages/contribute';
import AdminPage from '@/pages/admin';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { AppBar } from '@/components/app-bar';
import { isStaticSite } from '@/lib/static-site';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, retry: 1 } },
});

function Router() {
  const [location] = useLocation();
  return (
    <RoutedErrorBoundary>
      {location !== '/' && <AppBar />}
      <Switch>
        <Route path="/" component={CatalogPage} />
        <Route path="/items/:id" component={ItemPage} />
        {!isStaticSite && <Route path="/contribute" component={ContributePage} />}
        {!isStaticSite && <Route path="/admin" component={AdminPage} />}
        <Route component={NotFound} />
      </Switch>
      {!isStaticSite && location !== '/admin' && (
        <footer className="site-footnote" data-testid="footer-owner-access">
          <span>* </span>
          <Link href="/admin" className="text-link" data-testid="link-owner-footnote">Owner sign-in</Link>
        </footer>
      )}
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
