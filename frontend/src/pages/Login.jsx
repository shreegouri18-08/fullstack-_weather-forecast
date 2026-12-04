import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Sparkles, X } from 'lucide-react';
import api from '../services/api';
import AnimatedWeatherBg from '../components/AnimatedWeatherBg.jsx';
import WeatherIcon from '../components/WeatherIcon.jsx';
import GoogleAuthButton from '../components/GoogleAuthButton.jsx';

const REMEMBERED_EMAIL_KEY = 'weatherpulse_remembered_email';

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState(() => ({
    email: localStorage.getItem(REMEMBERED_EMAIL_KEY) || '',
    password: ''
  }));
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY)));
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetStep, setResetStep] = useState('request');
  const [resetMessage, setResetMessage] = useState('');
  const [resetType, setResetType] = useState('info');
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    const err = searchParams.get('error');
    if (err === 'google_not_configured') {
      setMessage('Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env.');
    } else if (err === 'google_auth_failed') {
      setMessage('Google authentication was cancelled or could not be verified. Please try again.');
    }
  }, [searchParams]);

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const trimmedEmail = form.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setMessage('Please enter a valid email address.');
      return;
    }
    if (!form.password) {
      setMessage('Please enter your password.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      await api.post('/auth/login', {
        email: trimmedEmail,
        password: form.password,
        rememberMe
      });
      if (rememberMe) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, trimmedEmail);
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }
      navigate('/', { replace: true });
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to log in. Check that the backend is running and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (event) => {
    event.preventDefault();
    setResetLoading(true);
    setResetMessage('');

    try {
      const { data } = await api.post('/auth/forgot-password', { email: resetEmail.trim() });
      setResetType('success');
      if (data.devResetToken) {
        setResetToken(data.devResetToken);
        setResetMessage(`${data.message} (Dev preview code auto-filled below)`);
      } else {
        setResetMessage(data.message);
      }
      setResetStep('confirm');
    } catch (error) {
      setResetType('error');
      setResetMessage(error.response?.data?.message || 'Unable to initiate password reset.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleConfirmReset = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmNewPassword) {
      setResetType('error');
      setResetMessage('New password and confirmation do not match.');
      return;
    }

    setResetLoading(true);
    setResetMessage('');

    try {
      const { data } = await api.post('/auth/reset-password', {
        token: resetToken,
        password: newPassword,
        confirmPassword: confirmNewPassword
      });
      setResetType('success');
      setResetMessage(data.message);
      setTimeout(() => {
        setForgotOpen(false);
        setResetStep('request');
        setResetToken('');
        setNewPassword('');
        setConfirmNewPassword('');
      }, 1500);
    } catch (error) {
      setResetType('error');
      setResetMessage(error.response?.data?.message || 'Unable to reset password.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <AnimatedWeatherBg variant="auth" />

      <section className="auth-layout">
        <aside className="auth-hero-panel">
          <div className="auth-hero-badge">
            <Sparkles size={15} />
            <span>Live Meteorological Intelligence</span>
          </div>
          <div className="auth-hero-icon">
            <WeatherIcon condition="Clouds" icon="02d" size={88} />
          </div>
          <h2>Weather Forecast Pro</h2>
          <p>
            Track real-time hyperlocal conditions, 24-hour &amp; 7-day forecast analytics, precipitation radar, and smart rain alerts in one sleek workspace.
          </p>
          <div className="auth-hero-metrics">
            <div><strong>24h &amp; 7-Day</strong><span>Real API Forecasts</span></div>
            <div><strong>Live Radar</strong><span>Interactive Map</span></div>
            <div><strong>Smart Alerts</strong><span>Rain &amp; UV Advisories</span></div>
          </div>
        </aside>

        <section className="auth-card glass-card">
          <div className="brand">
            <span className="brand-badge"><WeatherIcon condition="Clear" icon="01d" size={28} /></span>
            <div>
              <b>Weather Forecast</b>
              <small>Atmospheric Studio</small>
            </div>
          </div>

          <h1>Welcome back</h1>
          <p className="subtitle">Sign in to access your live weather dashboard</p>

          <form onSubmit={submit} noValidate>
            <label htmlFor="login-email">Email address</label>
            <div className="input-shell">
              <Mail size={18} className="input-icon" />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={update}
                placeholder="you@example.com"
                required
              />
            </div>

            <label htmlFor="login-password">Password</label>
            <div className="input-shell">
              <Lock size={18} className="input-icon" />
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={form.password}
                onChange={update}
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                className="eye-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="auth-options-row">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                className="text-link-btn"
                onClick={() => {
                  setResetEmail(form.email);
                  setResetMessage('');
                  setResetStep('request');
                  setForgotOpen(true);
                }}
              >
                Forgot password?
              </button>
            </div>

            {message && <p className="form-message error" role="alert">{message}</p>}

            <button type="submit" className="primary-btn" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="auth-divider"><span>or continue with</span></div>

          <GoogleAuthButton label="Sign in with Google" onError={setMessage} />

          <p className="auth-link">
            New to Weather Forecast? <Link to="/register">Create Account</Link>
          </p>
        </section>
      </section>

      {forgotOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="forgot-title">
          <div className="modal-card glass-card">
            <div className="modal-header">
              <h2 id="forgot-title">Reset Password</h2>
              <button type="button" className="icon-close-btn" onClick={() => setForgotOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            {resetStep === 'request' ? (
              <form onSubmit={handleRequestReset}>
                <p className="subtitle">Enter your registered email address to generate a password reset code.</p>
                <label htmlFor="reset-email">Email address</label>
                <div className="input-shell">
                  <Mail size={18} className="input-icon" />
                  <input
                    id="reset-email"
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>
                {resetMessage && <p className={`form-message ${resetType}`}>{resetMessage}</p>}
                <button type="submit" className="primary-btn" disabled={resetLoading}>
                  {resetLoading ? 'Generating...' : 'Send Reset Code'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset}>
                <label htmlFor="reset-token">Reset code</label>
                <div className="input-shell">
                  <input
                    id="reset-token"
                    type="text"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Paste reset code"
                    required
                  />
                </div>
                <label htmlFor="reset-new-password">New password</label>
                <div className="input-shell">
                  <input
                    id="reset-new-password"
                    type="password"
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    required
                  />
                </div>
                <label htmlFor="reset-confirm-password">Confirm new password</label>
                <div className="input-shell">
                  <input
                    id="reset-confirm-password"
                    type="password"
                    minLength={8}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Re-enter password"
                    required
                  />
                </div>
                {resetMessage && <p className={`form-message ${resetType}`}>{resetMessage}</p>}
                <button type="submit" className="primary-btn" disabled={resetLoading}>
                  {resetLoading ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
