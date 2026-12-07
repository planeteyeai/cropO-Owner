import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { ApiError } from '../api/ownerApi';
import { useAuth } from '../auth/AuthContext';
import { useMarketingAuth } from '../auth/MarketingAuthContext';
import { BrandLogo } from '../components/BrandLogo';

type PortalChoice = 'choose' | 'owner' | 'marketing';

export function LoginPage() {
  const { isAuthenticated: ownerOk, login: ownerLogin } = useAuth();
  const { isAuthenticated: marketingOk, login: marketingLoginFn } = useMarketingAuth();
  const [portal, setPortal] = useState<PortalChoice>('choose');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (ownerOk) return <Navigate to="/farmers" replace />;
  if (marketingOk) return <Navigate to="/marketing" replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (portal !== 'owner' && portal !== 'marketing') return;
    setError(null);
    setSubmitting(true);
    try {
      if (portal === 'owner') {
        await ownerLogin(phone.trim(), password);
      } else {
        await marketingLoginFn(phone.trim(), password);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        const msg = err.message || '';
        setError(
          /failed to fetch|networkerror|load failed/i.test(msg)
            ? 'Cannot reach backend server — check connection or CORS'
            : msg,
        );
      } else {
        setError('Login failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const isOwner = portal === 'owner';
  const isMarketing = portal === 'marketing';

  return (
    <div className="login-page">
      <div className="login-stage">
        <aside className="login-hero">
          <div className="login-hero-glow" />
          <div className="login-hero-content">
            <BrandLogo size="lg" className="brand-logo-lg" />
            <h1 className="login-hero-title">
              {isMarketing ? 'Marketing Dashboard' : 'Owner Dashboard'}
            </h1>
          </div>
          <div className="login-hero-pattern" />
        </aside>

        <section className="login-panel">
          <div className="login-panel-inner">
            <div className="login-brand mobile-only">
              <BrandLogo size="md" />
              <p className="login-kicker">
                {isMarketing ? 'Marketing Dashboard' : 'Owner Dashboard'}
              </p>
            </div>

            {portal === 'choose' ? (
              <>
                <div className="login-form-head">
                  <h2>Choose portal</h2>
                  <p>Select where you want to sign in. Owner and Marketing stay separate.</p>
                </div>
                <div className="login-portal-choices">
                  <button
                    type="button"
                    className="login-portal-card"
                    onClick={() => {
                      setPortal('owner');
                      setError(null);
                    }}
                  >
                    <strong>Owner / Admin</strong>
                    <span>Farmers, shipments & field reports</span>
                  </button>
                  <button
                    type="button"
                    className="login-portal-card"
                    onClick={() => {
                      setPortal('marketing');
                      setError(null);
                    }}
                  >
                    <strong>Marketing</strong>
                    <span>Notifications & offers</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="login-form-head">
                  <button
                    type="button"
                    className="back-link login-back"
                    onClick={() => {
                      setPortal('choose');
                      setError(null);
                      setPassword('');
                    }}
                  >
                    ← Back
                  </button>
                  <h2>{isOwner ? 'Owner sign in' : 'Marketing sign in'}</h2>
                  <p>
                    {isOwner
                      ? 'Enter your owner mobile and password.'
                      : 'Enter your marketing mobile and password.'}
                  </p>
                </div>

                <form className="login-form" onSubmit={handleSubmit} noValidate>
                  <label className="field">
                    <span>Mobile number</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="username"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </label>

                  <label className="field">
                    <span>Password</span>
                    <input
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </label>

                  {error && (
                    <div className="alert alert-error" role="alert">
                      {error}
                    </div>
                  )}

                  <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                    {submitting
                      ? 'Signing in…'
                      : isOwner
                        ? 'Enter owner dashboard'
                        : 'Enter marketing dashboard'}
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
