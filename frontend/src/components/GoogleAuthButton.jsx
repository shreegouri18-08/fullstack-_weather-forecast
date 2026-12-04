import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 5.04c1.64 0 3.12.56 4.28 1.66l3.2-3.2C17.54 1.69 14.99.67 12 .67 7.39.67 3.41 3.31 1.48 7.16l3.73 2.9C6.1 7.17 8.81 5.04 12 5.04z"
      />
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.47c-.29 1.52-1.14 2.81-2.42 3.68l3.74 2.9c2.18-2.01 3.7-4.97 3.7-8.82z"
      />
      <path
        fill="#FBBC05"
        d="M5.21 14.94a6.94 6.94 0 0 1 0-4.88L1.48 7.16a11.33 11.33 0 0 0 0 10.68l3.73-2.9z"
      />
      <path
        fill="#34A853"
        d="M12 23.33c3.24 0 5.95-1.07 7.93-2.91l-3.74-2.9c-1.07.72-2.44 1.15-4.19 1.15-3.19 0-5.9-2.13-6.79-5.02l-3.73 2.9c1.93 3.85 5.91 6.78 10.52 6.78z"
      />
    </svg>
  );
}

export default function GoogleAuthButton({ label = 'Continue with Google', onError }) {
  const navigate = useNavigate();
  const [config, setConfig] = useState({ googleClientId: '', googleOAuthEnabled: false, googleOneTapEnabled: false });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    api.get('/auth/config')
      .then(({ data }) => {
        if (active) setConfig(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleClick = async () => {
    onError?.('');

    if (config.googleOAuthEnabled) {
      setLoading(true);
      window.location.href = '/api/auth/google';
      return;
    }

    if (config.googleOneTapEnabled && config.googleClientId) {
      setLoading(true);
      try {
        await new Promise((resolve, reject) => {
          if (window.google?.accounts?.id) return resolve();
          const script = document.createElement('script');
          script.src = 'https://accounts.google.com/gsi/client';
          script.async = true;
          script.onload = resolve;
          script.onerror = () => reject(new Error('Failed to load Google Identity Services'));
          document.head.appendChild(script);
        });

        window.google.accounts.id.initialize({
          client_id: config.googleClientId,
          callback: async (response) => {
            try {
              await api.post('/auth/google', { credential: response.credential, rememberMe: true });
              navigate('/', { replace: true });
            } catch (err) {
              onError?.(err.response?.data?.message || 'Google Sign-In failed');
              setLoading(false);
            }
          }
        });
        window.google.accounts.id.prompt((notification) => {
          if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
            onError?.('Google prompt could not be opened. Configure GOOGLE_CLIENT_SECRET in backend/.env for full OAuth redirect.');
            setLoading(false);
          }
        });
      } catch (err) {
        onError?.(err.message || 'Unable to start Google Sign-In');
        setLoading(false);
      }
      return;
    }

    onError?.(
      'Google OAuth is ready in the backend—add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env to enable live Google Sign-In.'
    );
  };

  return (
    <button
      type="button"
      className="google-auth-btn"
      onClick={handleClick}
      disabled={loading}
    >
      <GoogleLogo />
      <span>{loading ? 'Connecting to Google...' : label}</span>
    </button>
  );
}
