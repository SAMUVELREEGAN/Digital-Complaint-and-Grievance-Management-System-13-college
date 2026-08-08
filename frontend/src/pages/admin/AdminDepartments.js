import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { departmentAPI } from '../../services/endpoints';
import LoadingScreen from '../../components/LoadingScreen';

export default function AdminDepartments() {
  const { showToast } = useOutletContext();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', description: '' });
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await departmentAPI.list('admin');
      setItems(res.data.departments || []);
    } catch (err) {
      showToast?.(err.message || 'Failed to load departments', 'error');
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
        await departmentAPI.update(editing, form);
        showToast?.('Department updated', 'success');
      } else {
        await departmentAPI.create(form);
        showToast?.('Department created', 'success');
      }
      setForm({ name: '', description: '' });
      setEditing(null);
      load();
    } catch (err) {
      showToast?.(err.message || 'Save failed', 'error');
    }
  };

  const startEdit = (item) => {
    setEditing(item._id);
    setForm({ name: item.name, description: item.description || '' });
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete department ${item.name}?`)) return;
    try {
      await departmentAPI.remove(item._id);
      showToast?.('Department deleted', 'success');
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
          <h2>Departments</h2>
          <p>Organize complaint routing by department</p>
        </div>
      </div>

      <form className="panel form-grid" onSubmit={submit}>
        <div className="form-field">
          <label>Name</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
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
            {editing ? 'Update Department' : 'Add Department'}
          </button>
          {editing && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setEditing(null);
                setForm({ name: '', description: '' });
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="card-grid">
        {items.map((item) => (
          <article key={item._id} className="info-card">
            <h3>{item.name}</h3>
            <p>{item.description || 'No description'}</p>
            <div className="actions">
              <button type="button" className="btn btn--sm btn--outline" onClick={() => startEdit(item)}>
                Edit
              </button>
              <button type="button" className="btn btn--sm btn--danger" onClick={() => remove(item)}>
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
