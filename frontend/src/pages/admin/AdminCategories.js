import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { categoryAPI, departmentAPI } from '../../services/endpoints';
import LoadingScreen from '../../components/LoadingScreen';

export default function AdminCategories() {
  const { showToast } = useOutletContext();
  const [items, setItems] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', description: '', department: '' });
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    try {
      const [catRes, deptRes] = await Promise.all([
        categoryAPI.list('admin'),
        departmentAPI.list('admin'),
      ]);
      setItems(catRes.data.categories || []);
      setDepartments(deptRes.data.departments || []);
    } catch (err) {
      showToast?.(err.message || 'Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await categoryAPI.update(editing, form);
        showToast?.('Category updated', 'success');
      } else {
        await categoryAPI.create(form);
        showToast?.('Category created', 'success');
      }
      setForm({ name: '', description: '', department: '' });
      setEditing(null);
      load();
    } catch (err) {
      showToast?.(err.message || 'Save failed', 'error');
    }
  };

  const startEdit = (item) => {
    setEditing(item._id);
    setForm({
      name: item.name,
      description: item.description || '',
      department: item.department?._id || '',
    });
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete category ${item.name}?`)) return;
    try {
      await categoryAPI.remove(item._id);
      showToast?.('Category deleted', 'success');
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
          <h2>Complaint Categories</h2>
          <p>Map categories to departments for routing</p>
        </div>
      </div>

      <form className="panel form-grid" onSubmit={submit}>
        <div className="form-field">
          <label>Name</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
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
        <div className="form-field form-field--full">
          <label>Description</label>
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
        <div className="form-actions form-field--full">
          <button type="submit" className="btn btn--primary">
            {editing ? 'Update Category' : 'Add Category'}
          </button>
          {editing && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setEditing(null);
                setForm({ name: '', description: '', department: '' });
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="table-wrap panel">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Department</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item._id}>
                <td>{item.name}</td>
                <td>{item.department?.name || '—'}</td>
                <td>{item.description || '—'}</td>
                <td className="actions">
                  <button type="button" className="btn btn--sm btn--outline" onClick={() => startEdit(item)}>
                    Edit
                  </button>
                  <button type="button" className="btn btn--sm btn--danger" onClick={() => remove(item)}>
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
