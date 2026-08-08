import axios from 'axios';
import { API_BASE, STORAGE_KEYS } from '../config';

let activeRole = null;

export const setActiveRole = (role) => {
  activeRole = role;
};

export const getActiveRole = () => activeRole;

export const getStoredSession = (role) => {
  const keys = STORAGE_KEYS[role];
  if (!keys) return { token: null, user: null };
  try {
    const token = localStorage.getItem(keys.token);
    const raw = localStorage.getItem(keys.user);
    const user = raw ? JSON.parse(raw) : null;
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
};

export const saveSession = (role, token, user) => {
  const keys = STORAGE_KEYS[role];
  if (!keys) return;
  localStorage.setItem(keys.token, token);
  localStorage.setItem(keys.user, JSON.stringify(user));
};

export const clearSession = (role) => {
  const keys = STORAGE_KEYS[role];
  if (!keys) return;
  localStorage.removeItem(keys.token);
  localStorage.removeItem(keys.user);
};

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const role = config.role || activeRole;
  if (role) {
    const { token } = getStoredSession(role);
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'Something went wrong. Please try again.';
    error.message = message;
    return Promise.reject(error);
  }
);

export default api;
