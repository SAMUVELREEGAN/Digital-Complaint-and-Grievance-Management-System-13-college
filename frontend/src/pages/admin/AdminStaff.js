import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { departmentAPI, userAPI } from '../../services/endpoints';
import PasswordInput from '../../components/PasswordInput';
import LoadingScreen from '../../components/LoadingScreen';

const emptyForm = { name: '', email: '', password: '', phone: '', department: '' };

export default function AdminStaff() {
  const { showToast } = useOutletContext();
  const [staff, setStaff] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [staffRes, deptRes] = await Promise.all([
        userAPI.staff(),
        departmentAPI.list('admin'),
      ]);
      setStaff(staffRes.data.staff || []);
      setDepartments(deptRes.data.departments || []);
    } catch (err) {
      showToast?.(err.message || 'Failed to load staff', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const createStaff = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userAPI.createStaff(form);
      showToast?.('Staff member created', 'success');
      setForm(emptyForm);
      setShowForm(false);
      load();
    } catch (err) {
      showToast?.(err.message || 'Failed to create staff', 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (member) => {
    if (!window.confirm(`Delete staff ${member.name}?`)) return;
    try {
      await userAPI.remove(member.id);
      showToast?.('Staff deleted', 'success');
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
          <h2>Staff</h2>
          <p>Department staff who handle assigned complaints</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? 'Cancel' : 'Add Staff'}
        </button>
      </div>

      {showForm && (
        <form className="panel form-grid" onSubmit={createStaff}>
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
          <div className="form-field">
            <label>Department</label>
            <select
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            >
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-actions form-field--full">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Saving...' : 'Create Staff'}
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
              <th>Department</th>
              <th>Phone</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td>{s.email}</td>
                <td>{s.department?.name || '—'}</td>
                <td>{s.phone || '—'}</td>
                <td>
                  <span className={`pill ${s.isActive ? 'pill--ok' : 'pill--off'}`}>
                    {s.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>
                  <button type="button" className="btn btn--sm btn--danger" onClick={() => remove(s)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {staff.length === 0 && <div className="empty-state">No staff members yet.</div>}
      </div>
    </div>
  );
}
