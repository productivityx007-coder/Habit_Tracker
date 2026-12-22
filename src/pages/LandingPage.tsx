import React from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  ArrowRight,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/common/Toast';
import { HabitFlowIcon } from '../components/common/HabitFlowIcon';
import { HabitBadge } from '../components/common/HabitBadge';
import { CadenceBackdrop } from '../components/common/CadenceBackdrop';

const GoogleMark: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" className="google-svg" aria-hidden="true">
    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
    <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
  </svg>
);

export const LandingPage: React.FC = () => {
  const {
    loginWithGoogle,
    loginAsGuest,
    user,
    loading: authLoading,
    authError,
    clearAuthError,
  } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [isLoggingIn, setIsLoggingIn] = React.useState(false);
  const redirectTimerRef = React.useRef<number | null>(null);

  const clearRedirectTimer = React.useCallback(() => {
    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        clearRedirectTimer();
        setIsLoggingIn(false);
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      clearRedirectTimer();
    };
  }, [clearRedirectTimer]);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const isAuthBusy = isLoggingIn || authLoading;

  const handleGoogleLogin = async () => {
    if (isAuthBusy) return;
    clearAuthError();
    setIsLoggingIn(true);

    try {
      const outcome = await loginWithGoogle('redirect');
      if (outcome === 'cancelled') {
        clearRedirectTimer();
        setIsLoggingIn(false);
        toast.info('Google sign-in was cancelled.');
      } else if (outcome === 'redirecting') {
        // Keep button disabled while browser navigates, with a safety fallback reset if navigation is interrupted
        clearRedirectTimer();
        redirectTimerRef.current = window.setTimeout(() => {
          setIsLoggingIn(false);
          redirectTimerRef.current = null;
        }, 10000);
      }
    } catch (err: any) {
      clearRedirectTimer();
      setIsLoggingIn(false);
      toast.error(err?.message || 'Google sign-in could not be completed.');
    }
  };

  const handleGuestLogin = () => {
    loginAsGuest();
    toast.success('Welcome to HabitFlow Demo! Enjoy exploring.');
    navigate('/dashboard');
  };

  const authStatusNotice = authError ? (
    <div
      role="alert"
      style={{
        marginTop: '4px',
        padding: '10px 12px',
        borderRadius: 'var(--radius-sm)',
        backgroundColor: 'var(--error-bg)',
        border: '1px solid var(--border-subtle)',
        color: 'var(--error-text)',
        fontSize: '0.8rem',
        lineHeight: 1.45,
        textAlign: 'left',
      }}
    >
      <p style={{ margin: 0 }}>{authError}</p>
    </div>
  ) : null;

  return (
    <div className="auth-page-root">
      <CadenceBackdrop seed={40721} />

      {/* MOBILE LOGIN LAYOUT (< 768px) */}
      <div className="mobile-login-view">
        <div className="mobile-login-card">
          <div className="mobile-login-header">
            <div className="mobile-brand-icon-wrap">
              <HabitFlowIcon size={24} />
            </div>
            <h1 className="mobile-brand-title">HabitFlow</h1>
          </div>

          <div className="mobile-login-tagline-wrap">
            <h2 className="mobile-welcome-heading" style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 500 }}>Build lasting consistency</h2>
            <p className="mobile-login-subtitle">
              Track daily routines across a monthly matrix, active streaks, and clear progress analytics.
            </p>
          </div>

          <div className="mobile-login-actions">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isAuthBusy}
              className="google-btn"
              aria-label="Continue with Google"
            >
              <GoogleMark />
              <span>
                {authLoading ? 'Completing sign-in...' : isLoggingIn ? 'Signing in...' : 'Continue with Google'}
              </span>
            </button>

            {authStatusNotice}

            <button
              type="button"
              onClick={handleGuestLogin}
              className="demo-btn"
            >
              <span>Explore Demo Mode</span>
              <ArrowRight size={15} />
            </button>
          </div>

          <div className="mobile-login-legal">
            <p>
              By continuing, you agree to our{' '}
              <span className="legal-link">Terms of Service</span> and{' '}
              <span className="legal-link">Privacy Policy</span>.
            </p>
          </div>
        </div>
      </div>

      {/* DESKTOP LOGIN LAYOUT (>= 768px) */}
      <div className="desktop-login-view">
        <header className="desktop-login-header">
          <div className="desktop-brand-group">
            <div className="brand-icon-wrapper">
              <HabitFlowIcon size={18} />
            </div>
            <div className="brand-text-wrap">
              <span className="brand-title">HabitFlow</span>
            </div>
          </div>

          <button type="button" onClick={handleGuestLogin} className="btn btn-secondary">
            <span>Demo Mode</span>
            <ArrowRight size={14} />
          </button>
        </header>

        <div className="desktop-split-container">
          <div className="desktop-split-left">
            <h1 className="desktop-hero-title">
              Build daily habits with <span className="highlight-text">quiet precision</span>.
            </h1>

            <p className="desktop-hero-desc">
              Track daily routines across a structured monthly matrix, review active streak momentum, and inspect consistency trends without clutter.
            </p>

            {/* Product Preview Card */}
            <div className="desktop-preview-box">
              <div className="preview-top-bar">
                <span className="preview-bar-title">Monthly Habit Matrix</span>
                <span className="preview-badge">Sample Workspace</span>
              </div>

              <div className="preview-content">
                <div className="preview-metrics-row">
                  <div className="preview-metric">
                    <span className="preview-metric-label">Monthly Rate</span>
                    <span className="preview-metric-value">74%</span>
                  </div>
                  <div className="preview-metric">
                    <span className="preview-metric-label">Top Streak</span>
                    <span className="preview-metric-value highlight">23 days</span>
                  </div>
                  <div className="preview-metric">
                    <span className="preview-metric-label">Active</span>
                    <span className="preview-metric-value">9 habits</span>
                  </div>
                </div>

                <div className="preview-habits-list">
                  {[
                    { icon: 'clock', color: '#609966', name: 'Wake up at 6AM', pct: '77%', done: true },
                    { icon: 'droplets', color: '#40513B', name: 'Drink 3L Water', pct: '57%', done: true },
                    { icon: 'dumbbell', color: '#609966', name: 'Strength Training', pct: '56%', done: true },
                    { icon: 'brain', color: '#40513B', name: 'Evening Reflection', pct: '40%', done: false },
                  ].map((h, i) => (
                    <div key={i} className="preview-habit-row">
                      <div className="preview-habit-info">
                        <HabitBadge icon={h.icon} color={h.color} size="sm" />
                        <span className="preview-habit-name">{h.name}</span>
                      </div>
                      <div className="preview-habit-right">
                        <span className="preview-habit-pct tabular-nums">{h.pct}</span>
                        <div className={`preview-check ${h.done ? 'checked' : ''}`}>
                          {h.done && <Check size={12} strokeWidth={2.75} />}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="desktop-split-right">
            <div className="desktop-auth-card">
              <div className="auth-card-header">
                <div className="brand-icon-wrapper" style={{ margin: '0 auto 14px', width: '44px', height: '44px' }}>
                  <HabitFlowIcon size={22} />
                </div>
                <h2 className="auth-card-title" style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', fontWeight: 500 }}>Sign in to HabitFlow</h2>
                <p className="auth-card-subtitle">
                  Sync your habit matrix and analytics across devices.
                </p>
              </div>

              <div className="auth-card-actions">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isAuthBusy}
                  className="google-btn"
                >
                  <GoogleMark />
                  <span>
                    {authLoading ? 'Completing sign-in...' : isLoggingIn ? 'Connecting...' : 'Continue with Google'}
                  </span>
                </button>

                {authStatusNotice}

                <div className="auth-divider">
                  <span>or</span>
                </div>

                <button
                  type="button"
                  onClick={handleGuestLogin}
                  className="btn btn-secondary desktop-demo-btn"
                >
                  <span>Explore Demo Mode</span>
                  <ArrowRight size={15} />
                </button>
              </div>

              <div className="auth-card-footer">
                <p>
                  By signing in, you agree to our{' '}
                  <span className="legal-link">Terms of Service</span> and{' '}
                  <span className="legal-link">Privacy Policy</span>.
                </p>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginTop: '12px', color: 'var(--text-muted)', fontSize: '0.74rem' }}>
                  <ShieldCheck size={14} color="var(--primary)" />
                  <span>Private owner-isolated Firebase storage</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
