import { type ReactNode, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import CatalogPage from '@/pages/catalog';
import ItemPage from '@/pages/item';
import ContributePage from '@/pages/contribute';
import { ArrowUpRight, BookOpen, Plus } from 'lucide-react';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import CatalogCaptureDialog from '@/components/catalog-capture-dialog';
import { isStaticSite } from '@/lib/static-site';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, retry: 1 } },
});

function Header() {
  const [captureOpen, setCaptureOpen] = useState(false);
  return (
    <>
      <header className="topbar">
        <Link href="/" className="brand" data-testid="link-home">
          <span className="brand-mark"><BookOpen size={17} strokeWidth={1.6} /></span>
          <span className="brand-name">Margin Notes</span>
        </Link>
        <nav className="top-links" aria-label="Main navigation">
          <Link href="/" data-testid="link-browse">Browse the collection</Link>
          {!isStaticSite && <button type="button" className="submit-link" onClick={() => setCaptureOpen(true)} data-testid="button-add-to-shelves">
            <Plus size={15} /> Add to the shelves <ArrowUpRight size={13} />
          </button>}
        </nav>
      </header>
      {!isStaticSite && <CatalogCaptureDialog open={captureOpen} onOpenChange={setCaptureOpen} />}
    </>
  );
}

function Router() {
  return (
    <RoutedErrorBoundary>
      <div className="catalog-shell">
        <Header />
        <Switch>
          <Route path="/" component={CatalogPage} />
          <Route path="/items/:id" component={ItemPage} />
          {!isStaticSite && <Route path="/contribute" component={ContributePage} />}
          <Route component={NotFound} />
        </Switch>
        <footer className="page-wrap" style={{ borderTop: '1px solid #d7d0c2', padding: '22px 0 30px', display: 'flex', justifyContent: 'space-between', gap: 16, color: '#7d877e', fontSize: 11 }}>
          <span>A shared index of visual culture, made by looking closely.</span>
          <span className="mono">Keep the good things in circulation</span>
        </footer>
      </div>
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
