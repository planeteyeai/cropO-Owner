import { Suspense, useCallback, useMemo } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useMarketingAuth } from '../auth/MarketingAuthContext';
import { BrandLogo } from './BrandLogo';
import { ErrorBoundary } from './ErrorBoundary';
import { PageLoader } from './PageLoader';

function navClass({ isActive }: { isActive: boolean }): string {
  return isActive ? 'sidebar-link active' : 'sidebar-link';
}

export function MarketingShell() {
  const { user, logout } = useMarketingAuth();

  const initials = useMemo(
    () => (user?.first_name?.[0] || user?.username?.[0] || 'M').toUpperCase(),
    [user?.first_name, user?.username],
  );

  const onLogout = useCallback(() => {
    logout();
  }, [logout]);

  return (
    <div className="app-shell marketing-shell">
      <header className="topbar">
        <div className="topbar-left">
          <BrandLogo to="/marketing" size="sm" className="brand-logo-nav" />
          <div className="topbar-title-block">
            <span className="topbar-product">Marketing</span>
          </div>
        </div>

        <div className="topbar-actions">
          {user ? (
            <div className="user-chip">
              <span className="user-avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="user-meta">
                <span className="user-name">
                  {user.first_name || user.username}
                </span>
              </span>
            </div>
          ) : null}
          <button type="button" className="btn btn-ghost" onClick={onLogout}>
            Log out
          </button>
        </div>
      </header>

      <div className="app-body">
        <aside className="sidebar" aria-label="Marketing">
          <nav className="sidebar-nav">
            <NavLink to="/marketing" end className={navClass}>
              <span className="sidebar-link-title">Home</span>
            </NavLink>
            <NavLink to="/marketing/notifications" className={navClass}>
              <span className="sidebar-link-title">Notifications</span>
            </NavLink>
            <NavLink to="/marketing/offers" className={navClass}>
              <span className="sidebar-link-title">Offers</span>
            </NavLink>
          </nav>
        </aside>

        <main className="main-content">
          <ErrorBoundary label="Marketing">
            <Suspense fallback={<PageLoader label="Loading…" />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
