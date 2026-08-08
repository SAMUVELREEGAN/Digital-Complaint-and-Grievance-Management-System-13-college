import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { setActiveRole } from '../services/api';
import LoadingScreen from './LoadingScreen';

export default function ProtectedRoute({ role, children }) {
  const { ready, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!ready) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated(role)) {
    const loginPath =
      role === 'admin' ? '/admin/login' : role === 'staff' ? '/staff/login' : '/login';
    return <Navigate to={loginPath} replace state={{ from: location.pathname }} />;
  }

  setActiveRole(role);
  return children;
}
