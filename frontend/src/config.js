export const API_BASE = 'http://localhost:8000/api';
export const UPLOAD_BASE = 'http://localhost:8000/uploads';

export const STORAGE_KEYS = {
  user: { token: 'cgms_user_token', user: 'cgms_user_data' },
  staff: { token: 'cgms_staff_token', user: 'cgms_staff_data' },
  admin: { token: 'cgms_admin_token', user: 'cgms_admin_data' },
};

export const ROLES = {
  USER: 'user',
  STAFF: 'staff',
  ADMIN: 'admin',
};

export const STATUS_COLORS = {
  Pending: '#d97706',
  'In Progress': '#2563eb',
  'Under Review': '#7c3aed',
  Resolved: '#059669',
  Rejected: '#dc2626',
  Closed: '#64748b',
};

export const PRIORITY_COLORS = {
  Low: '#64748b',
  Medium: '#2563eb',
  High: '#d97706',
  Urgent: '#dc2626',
};
