import { useState } from 'react';
import { sendAdminPasswordReset, signInAdmin } from '../services/adminService';
import { CalifncoAuthBrand, CalifncoMark, PortalIcon } from './CalifncoLogo';

export function AdminLogin({ configuredProjectId }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      if (resetMode) {
        await sendAdminPasswordReset(email);
        setNotice(
          `If an account exists for ${email.trim()}, a password reset link has been sent. Please check Inbox and Spam.`,
        );
      } else {
        await signInAdmin(email, password);
      }
    } catch (err) {
      setError(
        err?.message ||
          (resetMode ? 'Could not send reset email.' : 'Sign-in failed.'),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-split">
        <aside className="auth-showcase">
          <div className="showcase-top">
            <div className="showcase-brand">
              <div className="showcase-logo">
                <CalifncoMark size={28} />
              </div>
              <div>
                <div className="showcase-name">Califnco Pure Water</div>
                <div className="showcase-tag">Operations &amp; Wholesale Command</div>
              </div>
            </div>

            <h2 className="showcase-headline">
              Manage purifiers, dealers &amp; service dispatch in real time.
            </h2>

            <ul className="showcase-features">
              <li>
                <span className="feature-icon">
                  <PortalIcon name="orders" size={16} />
                </span>
                <div>
                  <strong>Live Order Tracking</strong>
                  <span>Instant Firestore sync across retail &amp; bulk dealer carts</span>
                </div>
              </li>
              <li>
                <span className="feature-icon">
                  <PortalIcon name="dealers" size={16} />
                </span>
                <div>
                  <strong>Wholesale Dealer Approvals</strong>
                  <span>Verify B2B partners and unlock wholesale pricing tiers</span>
                </div>
              </li>
              <li>
                <span className="feature-icon">
                  <PortalIcon name="service" size={16} />
                </span>
                <div>
                  <strong>Service Desk &amp; Alerts</strong>
                  <span>Schedule RO maintenance with automated email notifications</span>
                </div>
              </li>
            </ul>
          </div>

          <div className="showcase-foot">
            <span className="showcase-chip">
              <PortalIcon name="shield" size={14} />
              Firebase Project: {configuredProjectId}
            </span>
          </div>
        </aside>

        <section className="auth-card auth-card-split">
          <div className="mobile-auth-brand">
            <CalifncoAuthBrand subtitle={`Admin Portal • ${configuredProjectId}`} />
          </div>
          <p className="eyebrow">SECURE ADMIN ACCESS</p>
          <h1>{resetMode ? 'Reset Admin Password' : 'Administrator Sign In'}</h1>
          <p className="muted">
            {resetMode ? (
              <>
                Enter your administrator email and we will send a Firebase password
                reset link.
              </>
            ) : (
              <>
                Sign in with an authorized account whose Firestore{' '}
                <code>users/&#123;uid&#125;.role</code> is <code>&quot;admin&quot;</code>.
              </>
            )}
          </p>

          <form onSubmit={handleSubmit} className="stack-form">
            <label className="field">
              <span>Admin Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@califnco.com"
                disabled={loading}
              />
            </label>
            {!resetMode && (
              <label className="field">
                <span>Password</span>
                <div className="password-input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={loading}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </label>
            )}

            {notice && <div className="notice notice-info">{notice}</div>}
            {error && <div className="notice notice-error">{error}</div>}

            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading
                ? resetMode
                  ? 'Sending Reset Link...'
                  : 'Verifying Admin Role...'
                : resetMode
                  ? 'Send Password Reset Link'
                  : 'Sign In to Dashboard'}
            </button>

            <button
              type="button"
              className="link-btn"
              disabled={loading}
              onClick={() => {
                setResetMode((prev) => !prev);
                setError(null);
                setNotice(null);
              }}
            >
              {resetMode ? '← Back to Sign In' : 'Forgot password?'}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
