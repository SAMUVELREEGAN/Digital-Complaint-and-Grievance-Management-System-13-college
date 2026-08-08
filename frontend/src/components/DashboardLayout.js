import React, { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FiBell,
  FiMenu,
  FiX,
  FiLogOut,
  FiHome,
  FiFilePlus,
  FiList,
  FiUsers,
  FiGrid,
  FiTag,
  FiBarChart2,
  FiActivity,
  FiUser,
  FiSettings,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { notificationAPI } from '../services/endpoints';
import { setActiveRole } from '../services/api';
import Toast from './Toast';
import './DashboardLayout.css';

const NAV = {
  user: [
    { to: '/user/dashboard', label: 'Dashboard', icon: FiHome },
    { to: '/user/complaints/new', label: 'Submit Complaint', icon: FiFilePlus },
    { to: '/user/complaints', label: 'My Complaints', icon: FiList },
    { to: '/user/notifications', label: 'Notifications', icon: FiBell },
    { to: '/user/profile', label: 'Profile', icon: FiUser },
  ],
  staff: [
    { to: '/staff/dashboard', label: 'Dashboard', icon: FiHome },
    { to: '/staff/complaints', label: 'Assigned Complaints', icon: FiList },
    { to: '/staff/notifications', label: 'Notifications', icon: FiBell },
    { to: '/staff/profile', label: 'Profile', icon: FiUser },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: FiHome },
    { to: '/admin/complaints', label: 'Complaints', icon: FiList },
    { to: '/admin/users', label: 'Users', icon: FiUsers },
    { to: '/admin/staff', label: 'Staff', icon: FiSettings },
    { to: '/admin/admins', label: 'Admins', icon: FiUser },
    { to: '/admin/departments', label: 'Departments', icon: FiGrid },
    { to: '/admin/categories', label: 'Categories', icon: FiTag },
    { to: '/admin/reports', label: 'Reports', icon: FiBarChart2 },
    { to: '/admin/activity', label: 'Activity', icon: FiActivity },
    { to: '/admin/notifications', label: 'Notifications', icon: FiBell },
  ],
};

export default function DashboardLayout({ role }) {
  const { sessions, logout } = useAuth();
  const navigate = useNavigate();
  const user = sessions[role];
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setActiveRole(role);
  }, [role]);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await notificationAPI.list(role);
      setUnread(res.data.unreadCount || 0);
    } catch {
      // ignore background poll errors
    }
  }, [role]);

  useEffect(() => {
    fetchNotifications();
    const id = setInterval(fetchNotifications, 15000);
    return () => clearInterval(id);
  }, [fetchNotifications]);

  const handleLogout = () => {
    logout(role);
    const path = role === 'admin' ? '/admin/login' : role === 'staff' ? '/staff/login' : '/login';
    navigate(path, { replace: true });
  };

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  if (!user) return null;

  return (
    <div className="dash">
      <aside className={`dash__sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="dash__brand">
          <Link to="/">CampusVoice</Link>
          <button type="button" className="dash__close" onClick={() => setSidebarOpen(false)}>
            <FiX size={20} />
          </button>
        </div>
        <nav className="dash__nav">
          {NAV[role].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `dash__link ${isActive ? 'is-active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
              {item.label === 'Notifications' && unread > 0 && (
                <em className="dash__badge">{unread}</em>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="dash__user-card">
          <div>
            <strong>{user.name}</strong>
            <small>{user.email}</small>
            <span className="dash__role">{role}</span>
          </div>
          <button type="button" className="btn btn--ghost btn--sm" onClick={handleLogout}>
            <FiLogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="dash__overlay" onClick={() => setSidebarOpen(false)} />}

      <div className="dash__main">
        <header className="dash__topbar">
          <button type="button" className="dash__menu" onClick={() => setSidebarOpen(true)}>
            <FiMenu size={22} />
          </button>
          <div className="dash__topbar-title">
            <h1>{role === 'admin' ? 'Admin Panel' : role === 'staff' ? 'Staff Portal' : 'User Portal'}</h1>
            <p>Welcome back, {user.name}</p>
          </div>
          <Link
            to={`/${role}/notifications`}
            className="dash__bell"
            aria-label="Notifications"
          >
            <FiBell size={20} />
            {unread > 0 && <em>{unread > 9 ? '9+' : unread}</em>}
          </Link>
        </header>

        <main className="dash__content">
          <Outlet context={{ showToast, refreshNotifications: fetchNotifications, role, user }} />
        </main>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
