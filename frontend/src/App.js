import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import DashboardHome from './pages/DashboardHome';
import ComplaintList from './pages/ComplaintList';
import SubmitComplaint from './pages/SubmitComplaint';
import ComplaintDetail from './pages/ComplaintDetail';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import AdminUsers from './pages/admin/AdminUsers';
import AdminStaff from './pages/admin/AdminStaff';
import AdminAdmins from './pages/admin/AdminAdmins';
import AdminDepartments from './pages/admin/AdminDepartments';
import AdminCategories from './pages/admin/AdminCategories';
import AdminReports from './pages/admin/AdminReports';
import AdminActivity from './pages/admin/AdminActivity';

function RoleRoutes({ role }) {
  return (
    <ProtectedRoute role={role}>
      <DashboardLayout role={role} />
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login role="user" />} />
          <Route path="/register" element={<Register />} />
          <Route path="/staff/login" element={<Login role="staff" />} />
          <Route path="/admin/login" element={<Login role="admin" />} />

          <Route path="/user" element={<RoleRoutes role="user" />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DashboardHome />} />
            <Route path="complaints" element={<ComplaintList />} />
            <Route path="complaints/new" element={<SubmitComplaint />} />
            <Route path="complaints/:id" element={<ComplaintDetail />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="profile" element={<Profile />} />
          </Route>

          <Route path="/staff" element={<RoleRoutes role="staff" />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DashboardHome />} />
            <Route path="complaints" element={<ComplaintList />} />
            <Route path="complaints/:id" element={<ComplaintDetail />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="profile" element={<Profile />} />
          </Route>

          <Route path="/admin" element={<RoleRoutes role="admin" />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DashboardHome />} />
            <Route path="complaints" element={<ComplaintList />} />
            <Route path="complaints/:id" element={<ComplaintDetail />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="staff" element={<AdminStaff />} />
            <Route path="admins" element={<AdminAdmins />} />
            <Route path="departments" element={<AdminDepartments />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="activity" element={<AdminActivity />} />
            <Route path="notifications" element={<Notifications />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
