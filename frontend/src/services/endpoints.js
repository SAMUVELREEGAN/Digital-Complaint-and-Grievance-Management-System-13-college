import api from './api';

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  me: (role) => api.get('/auth/me', { role }),
  updateProfile: (data, role) => api.put('/auth/profile', data, { role }),
  changePassword: (data, role) => api.put('/auth/change-password', data, { role }),
};

export const complaintAPI = {
  list: (params, role) => api.get('/complaints', { params, role }),
  get: (id, role) => api.get(`/complaints/${id}`, { role }),
  create: (formData, role) =>
    api.post('/complaints', formData, {
      role,
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateStatus: (id, data, role) => api.put(`/complaints/${id}/status`, data, { role }),
  assign: (id, data, role) => api.put(`/complaints/${id}/assign`, data, { role }),
  addRemark: (id, data, role) => api.put(`/complaints/${id}/remark`, data, { role }),
  feedback: (id, data, role) => api.post(`/complaints/${id}/feedback`, data, { role }),
};

export const userAPI = {
  list: (params) => api.get('/users', { params, role: 'admin' }),
  staff: () => api.get('/users/staff', { role: 'admin' }),
  admins: () => api.get('/users/admins', { role: 'admin' }),
  createAdmin: (data) => api.post('/users/admins', data, { role: 'admin' }),
  createStaff: (data) => api.post('/users/staff', data, { role: 'admin' }),
  update: (id, data) => api.put(`/users/${id}`, data, { role: 'admin' }),
  remove: (id) => api.delete(`/users/${id}`, { role: 'admin' }),
};

export const departmentAPI = {
  list: (role) => api.get('/departments', { role }),
  create: (data) => api.post('/departments', data, { role: 'admin' }),
  update: (id, data) => api.put(`/departments/${id}`, data, { role: 'admin' }),
  remove: (id) => api.delete(`/departments/${id}`, { role: 'admin' }),
};

export const categoryAPI = {
  list: (role) => api.get('/categories', { role }),
  create: (data) => api.post('/categories', data, { role: 'admin' }),
  update: (id, data) => api.put(`/categories/${id}`, data, { role: 'admin' }),
  remove: (id) => api.delete(`/categories/${id}`, { role: 'admin' }),
};

export const notificationAPI = {
  list: (role) => api.get('/notifications', { role }),
  markRead: (id, role) => api.put(`/notifications/${id}/read`, {}, { role }),
  markAllRead: (role) => api.put('/notifications/read-all', {}, { role }),
};

export const reportAPI = {
  dashboard: (role) => api.get('/reports/dashboard', { role }),
  analytics: () => api.get('/reports/analytics', { role: 'admin' }),
  activity: (params) => api.get('/reports/activity', { params, role: 'admin' }),
};
