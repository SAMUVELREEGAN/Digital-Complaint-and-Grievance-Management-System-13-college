import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PasswordInput from '../components/PasswordInput';
import Toast from '../components/Toast';
import './Auth.css';

export default function Login({ role = 'user' }) {
  const { login, isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(role === 'admin' ? 'test@gamil.com' : '');
  const [password, setPassword] = useState(role === 'admin' ? '123' : '');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const titles = {
    user: { title: 'User Login', subtitle: 'Access your complaints and track progress', home: '/user/dashboard' },
    staff: { title: 'Staff Login', subtitle: 'Manage assigned grievances for your department', home: '/staff/dashboard' },
    admin: { title: 'Admin Login', subtitle: 'Monitor, manage, and report on all grievances', home: '/admin/dashboard' },
  };

  if (ready && isAuthenticated(role)) {
    return <Navigate to={titles[role].home} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email.trim(), password, role);
      navigate(titles[role].home, { replace: true });
    } catch (err) {
      setToast({ message: err.message || 'Login failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-page__panel">
        <Link to="/" className="auth-page__brand">
          CampusVoice
        </Link>
        <h1>{titles[role].title}</h1>
        <p className="auth-page__sub">{titles[role].subtitle}</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="you@example.com"
            autoComplete="email"
          />

          <label htmlFor="password">Password</label>
          <PasswordInput
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" className="btn btn--primary btn--block" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="auth-page__links">
          {role === 'user' && (
            <p>
              New here? <Link to="/register">Create an account</Link>
            </p>
          )}
          <p className="auth-page__portals">
            {role !== 'user' && <Link to="/login">User</Link>}
            {role !== 'staff' && <Link to="/staff/login">Staff</Link>}
            {role !== 'admin' && <Link to="/admin/login">Admin</Link>}
          </p>
        </div>
      </div>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
