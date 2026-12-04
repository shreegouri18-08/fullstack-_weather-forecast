import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import api from './services/api';
import Login from './pages/Login.jsx';
import Registration from './pages/Registration.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AnimatedWeatherBg from './components/AnimatedWeatherBg.jsx';

function ProtectedRoute({ children }) {
  const [status, setStatus] = useState('checking');
  const [user, setUser] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    api.get('/auth/profile')
      .then(({ data }) => {
        if (active) {
          setUser(data);
          if (data.preferences?.theme) {
            document.documentElement.setAttribute('data-theme', data.preferences.theme);
          }
          setStatus('authenticated');
        }
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 401) {
          setStatus('unauthenticated');
        } else {
          setErrorMessage(
            error.response?.data?.message || 'Unable to verify your session. Check that the backend is running.'
          );
          setStatus('error');
        }
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  if (status === 'checking') {
    return (
      <main className="auth-page">
        <AnimatedWeatherBg variant="auth" />
        <section className="auth-card glass-card center-card">
          <div className="loader-spinner" aria-hidden="true" />
          <p role="status">Verifying your weather session...</p>
        </section>
      </main>
    );
  }

  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace />;
  }

  if (status === 'error') {
    return (
      <main className="auth-page">
        <AnimatedWeatherBg variant="auth" />
        <section className="auth-card glass-card center-card">
          <p className="form-message error" role="alert">{errorMessage}</p>
          <button
            type="button"
            className="primary-btn"
            onClick={() => {
              setStatus('checking');
              setAttempt((value) => value + 1);
            }}
          >
            Retry Connection
          </button>
        </section>
      </main>
    );
  }

  return typeof children === 'function' ? children(user, setUser) : children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Registration />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            {(user, setUser) => <Dashboard user={user} onUserUpdate={setUser} />}
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
