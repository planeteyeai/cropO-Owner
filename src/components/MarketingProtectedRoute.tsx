import { Navigate, Outlet } from 'react-router-dom';
import { useMarketingAuth } from '../auth/MarketingAuthContext';

export function MarketingProtectedRoute() {
  const { isAuthenticated } = useMarketingAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Outlet />;
}
