import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import {
  clearMarketingSession,
  getMarketingAccessToken,
  getStoredMarketingUser,
  marketingLogin,
  saveMarketingSession,
  setMarketingUnauthorizedHandler,
} from '../api/marketingApi';
import type { MarketingUser } from '../types/marketing';

interface MarketingAuthContextValue {
  user: MarketingUser | null;
  isAuthenticated: boolean;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => void;
}

const MarketingAuthContext = createContext<MarketingAuthContextValue | null>(null);

export function MarketingAuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<MarketingUser | null>(() => {
    const stored = getStoredMarketingUser();
    const token = getMarketingAccessToken();
    if (stored && (stored.is_staff || stored.role) && token) return stored;
    if (!token) clearMarketingSession();
    return stored && token ? stored : null;
  });

  const logout = useCallback(() => {
    clearMarketingSession();
    setUser(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  useEffect(() => {
    setMarketingUnauthorizedHandler(() => {
      setUser(null);
      navigate('/login', { replace: true });
    });
    return () => setMarketingUnauthorizedHandler(() => undefined);
  }, [navigate]);

  const login = useCallback(
    async (phone: string, password: string) => {
      const res = await marketingLogin(phone, password);
      if (!res.access || !res.user?.is_staff) {
        clearMarketingSession();
        throw new Error('Staff credentials are required for the Marketing panel.');
      }
      saveMarketingSession(res.access, res.refresh, res.user);
      setUser(res.user);
      navigate('/marketing', { replace: true });
    },
    [navigate],
  );

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user && getMarketingAccessToken()),
      login,
      logout,
    }),
    [user, login, logout],
  );

  return (
    <MarketingAuthContext.Provider value={value}>{children}</MarketingAuthContext.Provider>
  );
}

export function useMarketingAuth(): MarketingAuthContextValue {
  const ctx = useContext(MarketingAuthContext);
  if (!ctx) throw new Error('useMarketingAuth must be used within MarketingAuthProvider');
  return ctx;
}
