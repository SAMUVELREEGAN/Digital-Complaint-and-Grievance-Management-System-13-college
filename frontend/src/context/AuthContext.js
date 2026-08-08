import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authAPI } from '../services/endpoints';
import { clearSession, getStoredSession, saveSession, setActiveRole } from '../services/api';
import { ROLES } from '../config';

const AuthContext = createContext(null);

const emptySessions = () => ({
  user: null,
  staff: null,
  admin: null,
});

export function AuthProvider({ children }) {
  const [sessions, setSessions] = useState(emptySessions);
  const [ready, setReady] = useState(false);
  const validatingRef = useRef(false);

  const hydrate = useCallback(async () => {
    if (validatingRef.current) return;
    validatingRef.current = true;

    const next = emptySessions();
    const roles = [ROLES.USER, ROLES.STAFF, ROLES.ADMIN];

    await Promise.all(
      roles.map(async (role) => {
        const { token, user } = getStoredSession(role);
        if (!token || !user) return;

        // Trust stored session immediately to avoid flicker, then validate quietly
        next[role] = user;

        try {
          const res = await authAPI.me(role);
          if (res.data?.success && res.data.user?.role === role) {
            next[role] = res.data.user;
            saveSession(role, token, res.data.user);
          } else {
            clearSession(role);
            next[role] = null;
          }
        } catch (err) {
          // Only clear on auth failure — keep session on network errors to avoid flicker
          if (err.response?.status === 401) {
            clearSession(role);
            next[role] = null;
          }
        }
      })
    );

    setSessions({ ...next });
    setReady(true);
    validatingRef.current = false;
  }, []);

  useEffect(() => {
    // Instant paint from localStorage to prevent redirect flicker
    const instant = emptySessions();
    [ROLES.USER, ROLES.STAFF, ROLES.ADMIN].forEach((role) => {
      const { token, user } = getStoredSession(role);
      if (token && user && user.role === role) {
        instant[role] = user;
      }
    });
    setSessions(instant);
    setReady(true);
    hydrate();
  }, [hydrate]);

  // Sync only the changed role key across tabs — never wipe other roles
  useEffect(() => {
    const onStorage = (e) => {
      if (!e.key) return;
      const role = Object.keys({ user: 1, staff: 1, admin: 1 }).find(
        (r) => e.key === `cgms_${r}_token` || e.key === `cgms_${r}_data`
      );
      if (!role) return;

      setSessions((prev) => {
        const { token, user } = getStoredSession(role);
        if (token && user && user.role === role) {
          return { ...prev, [role]: user };
        }
        return { ...prev, [role]: null };
      });
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = useCallback(async (email, password, role) => {
    const res = await authAPI.login({ email, password, role });
    const { token, user } = res.data;
    if (!token || !user || user.role !== role) {
      throw new Error(res.data?.message || 'Login failed');
    }
    saveSession(role, token, user);
    setActiveRole(role);
    setSessions((prev) => ({ ...prev, [role]: user }));
    return user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await authAPI.register(payload);
    const { token, user } = res.data;
    saveSession(ROLES.USER, token, user);
    setActiveRole(ROLES.USER);
    setSessions((prev) => ({ ...prev, user }));
    return user;
  }, []);

  const logout = useCallback((role) => {
    clearSession(role);
    setSessions((prev) => ({ ...prev, [role]: null }));
  }, []);

  const updateSessionUser = useCallback((role, user) => {
    const { token } = getStoredSession(role);
    if (token && user) {
      saveSession(role, token, user);
      setSessions((prev) => ({ ...prev, [role]: user }));
    }
  }, []);

  const value = useMemo(
    () => ({
      ready,
      sessions,
      user: sessions.user,
      staff: sessions.staff,
      admin: sessions.admin,
      login,
      register,
      logout,
      updateSessionUser,
      isAuthenticated: (role) => Boolean(sessions[role]),
    }),
    [ready, sessions, login, register, logout, updateSessionUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
