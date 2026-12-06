import { type ReactNode } from 'react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { Shell } from '@/components/shell';
import { StoreProvider } from '@/lib/store';
import { AuthBoundary } from '@/components/auth-boundary';
import NotFound from '@/pages/not-found';
import Overview from '@/pages/overview';
import Sources from '@/pages/sources';
import SourceReader from '@/pages/source-reader';
import Review from '@/pages/review';
import Library from '@/pages/library';
import ItemDetail from '@/pages/item-detail';
import Study from '@/pages/study';
import Understanding from '@/pages/understanding';
import Settings from '@/pages/settings';

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function Router() {
  return (
    <Shell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Overview} />
          <Route path="/sources" component={Sources} />
          <Route path="/sources/:id" component={SourceReader} />
          <Route path="/review" component={Review} />
          <Route path="/library" component={Library} />
          <Route path="/library/:id" component={ItemDetail} />
          <Route path="/study" component={Study} />
          <Route path="/understanding" component={Understanding} />
          <Route path="/settings" component={Settings} />
          <Route component={NotFound} />
        </Switch>
      </RoutedErrorBoundary>
    </Shell>
  );
}

function App() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <AuthBoundary>
        <StoreProvider>
          <TooltipProvider>
          <Router />
            <Toaster />
          </TooltipProvider>
        </StoreProvider>
      </AuthBoundary>
    </WouterRouter>
  );
}

export default App;
