import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Phone, ShieldCheck, User, X } from 'lucide-react';
import api from '../services/api';
import AnimatedWeatherBg from '../components/AnimatedWeatherBg.jsx';
import WeatherIcon from '../components/WeatherIcon.jsx';
import GoogleAuthButton from '../components/GoogleAuthButton.jsx';
import { getPasswordStrength } from '../utils/weatherUtils';

export default function Registration() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: ''
  });
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('error');
  const [loading, setLoading] = useState(false);

  const strength = getPasswordStrength(form.password);

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const trimmedName = form.fullName.trim();
    const trimmedEmail = form.email.trim();
    const trimmedMobile = form.mobile.trim();

    if (trimmedName.length < 3 || trimmedName.length > 80) {
      setMessageType('error');
      setMessage('Full name must be between 3 and 80 characters.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setMessageType('error');
      setMessage('Please enter a valid email address.');
      return;
    }

    if (!/^\+?[0-9\s-]{7,16}$/.test(trimmedMobile)) {
      setMessageType('error');
      setMessage('Please enter a valid mobile number (7 to 15 digits).');
      return;
    }

    if (form.password.length < 8) {
      setMessageType('error');
      setMessage('Password must be at least 8 characters long.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setMessageType('error');
      setMessage('Password and confirmation do not match.');
      return;
    }

    if (!acceptedTerms) {
      setMessageType('error');
      setMessage('Please accept the Terms and Conditions to create your account.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const response = await api.post('/auth/register', {
        ...form,
        fullName: trimmedName,
        email: trimmedEmail,
        mobile: trimmedMobile,
        acceptedTerms
      });
      setMessageType('success');
      setMessage(response.data.message || 'Registration successful. Redirecting to login...');
      setTimeout(() => navigate('/login'), 1300);
    } catch (error) {
      setMessageType('error');
      setMessage(error.response?.data?.message || 'Unable to register. Check that the backend is running and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <AnimatedWeatherBg variant="auth" />

      <section className="auth-layout">
        <aside className="auth-hero-panel">
          <div className="auth-hero-badge">
            <ShieldCheck size={15} />
            <span>Personalized Forecast Workspace</span>
          </div>
          <div className="auth-hero-icon">
            <WeatherIcon condition="Rain" icon="10d" size={88} />
          </div>
          <h2>Join Weather Forecast Pro</h2>
          <p>
            Save your favourite global cities, compare live climate metrics side-by-side, and receive instant rain probability &amp; UV advisories.
          </p>
          <div className="auth-hero-metrics">
            <div><strong>MongoDB Sync</strong><span>Saved Cities &amp; History</span></div>
            <div><strong>°C / °F &amp; Dark UI</strong><span>Custom Preferences</span></div>
            <div><strong>OAuth 2.0</strong><span>Google Sign-Up</span></div>
          </div>
        </aside>

        <section className="auth-card glass-card">
          <div className="brand">
            <span className="brand-badge"><WeatherIcon condition="Clear" icon="01d" size={28} /></span>
            <div>
              <b>Weather Forecast</b>
              <small>Create Account</small>
            </div>
          </div>

          <h1>Create account</h1>
          <p className="subtitle">Register to unlock live forecasts, charts, and alerts</p>

          <form onSubmit={submit} noValidate>
            <label htmlFor="register-name">Full Name</label>
            <div className="input-shell">
              <User size={18} className="input-icon" />
              <input
                id="register-name"
                name="fullName"
                autoComplete="name"
                minLength={3}
                maxLength={80}
                value={form.fullName}
                onChange={update}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="form-two-col">
              <div>
                <label htmlFor="register-email">Email Address</label>
                <div className="input-shell">
                  <Mail size={18} className="input-icon" />
                  <input
                    id="register-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    value={form.email}
                    onChange={update}
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="register-mobile">Mobile Number</label>
                <div className="input-shell">
                  <Phone size={18} className="input-icon" />
                  <input
                    id="register-mobile"
                    name="mobile"
                    type="tel"
                    autoComplete="tel"
                    value={form.mobile}
                    onChange={update}
                    placeholder="+91 9876543210"
                    required
                  />
                </div>
              </div>
            </div>

            <label htmlFor="register-password">Password</label>
            <div className="input-shell">
              <Lock size={18} className="input-icon" />
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                value={form.password}
                onChange={update}
                placeholder="At least 8 characters"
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

            {form.password && (
              <div className="password-strength" aria-live="polite">
                <div className="strength-bars">
                  {[1, 2, 3, 4].map((level) => (
                    <span key={level} className={strength.score >= level ? `active level-${strength.score}` : ''} />
                  ))}
                </div>
                <small>Strength: {strength.label}</small>
              </div>
            )}

            <label htmlFor="register-confirm-password">Confirm Password</label>
            <div className="input-shell">
              <Lock size={18} className="input-icon" />
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                value={form.confirmPassword}
                onChange={update}
                placeholder="Enter your password again"
                required
              />
              <button
                type="button"
                className="eye-toggle"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="auth-options-row">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                />
                <span>
                  I accept the{' '}
                  <button type="button" className="text-link-btn inline-link" onClick={() => setTermsOpen(true)}>
                    Terms &amp; Conditions
                  </button>
                </span>
              </label>
            </div>

            {message && (
              <p className={`form-message ${messageType}`} role={messageType === 'error' ? 'alert' : 'status'}>
                {message}
              </p>
            )}

            <button type="submit" className="primary-btn" disabled={loading}>
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="auth-divider"><span>or sign up with</span></div>

          <GoogleAuthButton label="Sign up with Google" onError={(err) => { setMessageType('error'); setMessage(err); }} />

          <p className="auth-link">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </section>
      </section>

      {termsOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="terms-title">
          <div className="modal-card glass-card">
            <div className="modal-header">
              <h2 id="terms-title">Terms &amp; Conditions</h2>
              <button type="button" className="icon-close-btn" onClick={() => setTermsOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="terms-body">
              <p>1. Your account information (name, email, mobile number, saved cities, and weather preferences) is stored securely in MongoDB for personalized forecasts.</p>
              <p>2. Passwords are encrypted using bcrypt and sessions use HttpOnly signed tokens.</p>
              <p>3. Weather forecasts are sourced from live meteorological APIs (Open-Meteo / OpenWeatherMap) and should be used alongside official local advisories during severe weather.</p>
            </div>
            <button
              type="button"
              className="primary-btn"
              onClick={() => {
                setAcceptedTerms(true);
                setTermsOpen(false);
              }}
            >
              Accept &amp; Continue
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
