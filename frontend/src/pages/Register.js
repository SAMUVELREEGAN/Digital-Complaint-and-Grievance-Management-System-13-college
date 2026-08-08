import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PasswordInput from '../components/PasswordInput';
import Toast from '../components/Toast';
import './Auth.css';

export default function Register() {
  const { register, isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    studentId: '',
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  if (ready && isAuthenticated('user')) {
    return <Navigate to="/user/dashboard" replace />;
  }

  const onChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form);
      navigate('/user/dashboard', { replace: true });
    } catch (err) {
      setToast({ message: err.message || 'Registration failed', type: 'error' });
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
        <h1>Create Account</h1>
        <p className="auth-page__sub">Register to submit and track institutional grievances</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="name">Full Name</label>
          <input id="name" name="name" value={form.name} onChange={onChange} required />

          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" value={form.email} onChange={onChange} required />

          <label htmlFor="password">Password</label>
          <PasswordInput
            id="password"
            name="password"
            value={form.password}
            onChange={onChange}
            required
            autoComplete="new-password"
          />

          <label htmlFor="phone">Phone</label>
          <input id="phone" name="phone" value={form.phone} onChange={onChange} />

          <label htmlFor="studentId">Student / Employee ID</label>
          <input id="studentId" name="studentId" value={form.studentId} onChange={onChange} />

          <button type="submit" className="btn btn--primary btn--block" disabled={loading}>
            {loading ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <div className="auth-page__links">
          <p>
            Already registered? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
