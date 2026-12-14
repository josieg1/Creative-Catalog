import { type ReactNode, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import CatalogPage from '@/pages/catalog';
import ItemPage from '@/pages/item';
import ContributePage from '@/pages/contribute';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { AppBar } from '@/components/app-bar';
import CatalogCaptureDialog from '@/components/catalog-capture-dialog';
import { isStaticSite } from '@/lib/static-site';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, retry: 1 } },
});

function AddFab() {
  const [captureOpen, setCaptureOpen] = useState(false);
  if (isStaticSite) return null;
  return (
    <>
      <button type="button" className="fab state" onClick={() => setCaptureOpen(true)} data-testid="button-add-to-shelves" aria-label="Add to the catalog">
        <PixelIcon name="plus" /><span className="fab-label">Add</span>
      </button>
      <CatalogCaptureDialog open={captureOpen} onOpenChange={setCaptureOpen} />
    </>
  );
}

function Router() {
  const [location] = useLocation();
  return (
    <RoutedErrorBoundary>
      {location !== '/' && <AppBar />}
      <Switch>
        <Route path="/" component={CatalogPage} />
        <Route path="/items/:id" component={ItemPage} />
        {!isStaticSite && <Route path="/contribute" component={ContributePage} />}
        <Route component={NotFound} />
      </Switch>
      <AddFab />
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
