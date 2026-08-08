import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { format } from 'date-fns';
import { userAPI } from '../../services/endpoints';
import PasswordInput from '../../components/PasswordInput';
import LoadingScreen from '../../components/LoadingScreen';

const emptyForm = { name: '', email: '', password: '', phone: '' };

export default function AdminAdmins() {
  const { showToast } = useOutletContext();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await userAPI.admins();
      setAdmins(res.data.admins || []);
    } catch (err) {
      showToast?.(err.message || 'Failed to load admins', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const createAdmin = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userAPI.createAdmin(form);
      showToast?.('Admin created successfully', 'success');
      setForm(emptyForm);
      setShowForm(false);
      load();
    } catch (err) {
      showToast?.(err.message || 'Failed to create admin', 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (admin) => {
    if (!window.confirm(`Delete admin ${admin.name}?`)) return;
    try {
      await userAPI.remove(admin.id);
      showToast?.('Admin deleted', 'success');
      load();
    } catch (err) {
      showToast?.(err.message || 'Delete failed', 'error');
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h2>Admins</h2>
          <p>Manage administrator accounts</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? 'Cancel' : 'Add Admin'}
        </button>
      </div>

      {showForm && (
        <form className="panel form-grid" onSubmit={createAdmin}>
          <div className="form-field">
            <label>Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-field">
            <label>Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label>Password</label>
            <PasswordInput
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              autoComplete="new-password"
            />
          </div>
          <div className="form-field">
            <label>Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="form-actions form-field--full">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Saving...' : 'Create Admin'}
            </button>
          </div>
        </form>
      )}

      <div className="table-wrap panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((a) => (
              <tr key={a.id}>
                <td>{a.name}</td>
                <td>{a.email}</td>
                <td>{a.phone || '—'}</td>
                <td>{format(new Date(a.createdAt), 'dd MMM yyyy')}</td>
                <td>
                  <button type="button" className="btn btn--sm btn--danger" onClick={() => remove(a)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
