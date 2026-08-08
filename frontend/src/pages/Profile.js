import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/endpoints';
import PasswordInput from '../components/PasswordInput';

export default function Profile() {
  const { role, user, showToast } = useOutletContext();
  const { updateSessionUser } = useAuth();
  const [profile, setProfile] = useState({
    name: user.name || '',
    phone: user.phone || '',
    studentId: user.studentId || '',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [saving, setSaving] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authAPI.updateProfile(profile, role);
      updateSessionUser(role, res.data.user);
      showToast?.('Profile updated', 'success');
    } catch (err) {
      showToast?.(err.message || 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authAPI.changePassword(passwords, role);
      setPasswords({ currentPassword: '', newPassword: '' });
      showToast?.('Password changed', 'success');
    } catch (err) {
      showToast?.(err.message || 'Password change failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h2>Profile</h2>
          <p>Manage your account information</p>
        </div>
      </div>

      <div className="detail-grid">
        <form className="panel form-stack" onSubmit={saveProfile}>
          <h3>Account Details</h3>
          <label>Email</label>
          <input value={user.email} disabled />
          <label>Role</label>
          <input value={user.role} disabled />
          <label>Name</label>
          <input
            value={profile.name}
            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            required
          />
          <label>Phone</label>
          <input
            value={profile.phone}
            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
          />
          {role === 'user' && (
            <>
              <label>Student / Employee ID</label>
              <input
                value={profile.studentId}
                onChange={(e) => setProfile({ ...profile, studentId: e.target.value })}
              />
            </>
          )}
          <button type="submit" className="btn btn--primary" disabled={saving}>
            Save Profile
          </button>
        </form>

        <form className="panel form-stack" onSubmit={changePassword}>
          <h3>Change Password</h3>
          <label>Current Password</label>
          <PasswordInput
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            required
            autoComplete="current-password"
          />
          <label>New Password</label>
          <PasswordInput
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            required
            autoComplete="new-password"
          />
          <button type="submit" className="btn btn--outline" disabled={saving}>
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
