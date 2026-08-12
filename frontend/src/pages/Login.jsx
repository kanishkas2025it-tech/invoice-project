import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
} from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    setError('');
    setLoading(true);

    try {
      console.log('Attempting login:', email);

      const res = await authAPI.login(email, password);

      console.log('Login response:', res.data);

      const { access_token, user } = res.data;

      // Save authentication data
      localStorage.setItem('token', access_token);
      localStorage.setItem('user', JSON.stringify(user));

      // Call callback only if it exists
      if (onLoginSuccess) {
        onLoginSuccess(user);
      }

      // Go to dashboard
      navigate('/dashboard');

    } catch (err) {
      console.error('Login error:', err);

      if (err.response) {
        console.error('Status:', err.response.status);
        console.error('Response:', err.response.data);

        setError(
          err.response.data?.detail ||
          'Login failed. Please check credentials.'
        );
      } else if (err.request) {
        setError(
          'Cannot connect to backend. Please make sure FastAPI is running.'
        );
      } else {
        setError('Login failed. Please try again.');
      }

    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (role) => {
    if (role === 'ADMIN') {
      setEmail('admin@invoiceguard.com');
      setPassword('admin123');
    } else {
      setEmail('finance@invoiceguard.com');
      setPassword('finance123');
    }

    setError('');
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'radial-gradient(circle at 50% 20%, #1e293b 0%, #0a0d14 100%)',
        padding: '2rem',
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: '440px',
          padding: '2.5rem',
          boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
        }}
      >
        {/* Logo / Heading */}
        <div
          style={{
            textAlign: 'center',
            marginBottom: '2rem',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              background: 'var(--accent-gradient)',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem auto',
              boxShadow: '0 0 24px var(--accent-glow)',
            }}
          >
            <ShieldCheck size={32} color="#fff" />
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '1.75rem',
              fontWeight: 800,
            }}
          >
            InvoiceGuard AI
          </h1>

          <p
            style={{
              color: 'var(--text-secondary)',
              fontSize: '0.9rem',
              marginTop: '0.35rem',
            }}
          >
            Enterprise Invoice Fraud Detection & Prevention System
          </p>
        </div>

        {/* Error */}
        {error && (
          <div
            style={{
              padding: '0.75rem 1rem',
              background: 'rgba(239,68,68,0.15)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 'var(--radius-md)',
              color: '#ef4444',
              fontSize: '0.875rem',
              marginBottom: '1.5rem',
            }}
          >
            {error}
          </div>
        )}

        {/* Login Form */}
        <form
          onSubmit={handleLogin}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
          }}
        >
          {/* Email */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '0.4rem',
              }}
            >
              Corporate Email Address
            </label>

            <div style={{ position: 'relative' }}>
              <Mail
                size={18}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />

              <input
                type="email"
                required
                className="form-control"
                style={{
                  paddingLeft: '2.5rem',
                }}
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '0.4rem',
              }}
            >
              Password
            </label>

            <div style={{ position: 'relative' }}>
              <Lock
                size={18}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />

              <input
                type="password"
                required
                className="form-control"
                style={{
                  paddingLeft: '2.5rem',
                }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {/* Sign In */}
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{
              width: '100%',
              padding: '0.8rem',
              marginTop: '0.5rem',
            }}
          >
            {loading
              ? 'Authenticating...'
              : 'Sign In to Console'}

            <ArrowRight size={18} />
          </button>
        </form>

        {/* Demo Login */}
        <div
          style={{
            marginTop: '2rem',
            paddingTop: '1.5rem',
            borderTop: '1px solid var(--border-color)',
          }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
              fontWeight: 700,
              textAlign: 'center',
              marginBottom: '0.75rem',
              letterSpacing: '0.05em',
            }}
          >
            Quick Demo Auto-Fill Credentials
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.75rem',
            }}
          >
            <button
              type="button"
              onClick={() => handleQuickLogin('ADMIN')}
              className="btn btn-secondary"
              style={{
                fontSize: '0.8rem',
                padding: '0.5rem',
              }}
            >
              Demo Admin
            </button>

            <button
              type="button"
              onClick={() => handleQuickLogin('FINANCE')}
              className="btn btn-secondary"
              style={{
                fontSize: '0.8rem',
                padding: '0.5rem',
              }}
            >
              Demo Finance
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}