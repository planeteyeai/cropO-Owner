import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { MarketingAuthProvider, useMarketingAuth } from './auth/MarketingAuthContext';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MarketingProtectedRoute } from './components/MarketingProtectedRoute';
import { MarketingShell } from './components/MarketingShell';
import { PageLoader } from './components/PageLoader';
import { ProtectedRoute } from './components/ProtectedRoute';

const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const FarmerListPage = lazy(() =>
  import('./pages/FarmerListPage').then((m) => ({ default: m.FarmerListPage })),
);
const FarmerDetailPage = lazy(() =>
  import('./pages/FarmerDetailPage').then((m) => ({ default: m.FarmerDetailPage })),
);
const ShipmentListPage = lazy(() =>
  import('./pages/ShipmentListPage').then((m) => ({ default: m.ShipmentListPage })),
);
const ShipmentDetailPage = lazy(() =>
  import('./pages/ShipmentDetailPage').then((m) => ({ default: m.ShipmentDetailPage })),
);
const MarketingHomePage = lazy(() =>
  import('./pages/marketing/MarketingHomePage').then((m) => ({
    default: m.MarketingHomePage,
  })),
);
const MarketingNotificationsPage = lazy(() =>
  import('./pages/marketing/MarketingNotificationsPage').then((m) => ({
    default: m.MarketingNotificationsPage,
  })),
);
const MarketingOffersPage = lazy(() =>
  import('./pages/marketing/MarketingOffersPage').then((m) => ({
    default: m.MarketingOffersPage,
  })),
);

function RootRedirect() {
  const { isAuthenticated: ownerOk } = useAuth();
  const { isAuthenticated: marketingOk } = useMarketingAuth();
  if (ownerOk) return <Navigate to="/farmers" replace />;
  if (marketingOk) return <Navigate to="/marketing" replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <MarketingAuthProvider>
          <ErrorBoundary label="App">
            <Suspense fallback={<PageLoader label="Loading page…" />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />

                {/* Owner portal — unchanged */}
                <Route element={<ProtectedRoute />}>
                  <Route element={<AppShell />}>
                    <Route path="/farmers" element={<FarmerListPage />} />
                    <Route path="/farmers/:id" element={<FarmerDetailPage />} />
                    <Route path="/shipments" element={<ShipmentListPage />} />
                    <Route path="/shipments/:type/:id" element={<ShipmentDetailPage />} />
                  </Route>
                </Route>

                {/* Marketing portal — isolated session + routes */}
                <Route element={<MarketingProtectedRoute />}>
                  <Route element={<MarketingShell />}>
                    <Route path="/marketing" element={<MarketingHomePage />} />
                    <Route
                      path="/marketing/notifications"
                      element={<MarketingNotificationsPage />}
                    />
                    <Route path="/marketing/offers" element={<MarketingOffersPage />} />
                  </Route>
                </Route>

                <Route path="/" element={<RootRedirect />} />
                <Route path="*" element={<RootRedirect />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </MarketingAuthProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
