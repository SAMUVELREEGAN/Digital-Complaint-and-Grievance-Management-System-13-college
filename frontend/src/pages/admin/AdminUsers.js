import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { format } from 'date-fns';
import { userAPI } from '../../services/endpoints';
import LoadingScreen from '../../components/LoadingScreen';

export default function AdminUsers() {
  const { showToast } = useOutletContext();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await userAPI.list({ role: 'user', search: search || undefined, limit: 100 });
      setUsers(res.data.users || []);
    } catch (err) {
      showToast?.(err.message || 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, showToast]);

  useEffect(() => {
    setLoading(true);
    load();
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
  }, [load]);

  const toggleActive = async (user) => {
    try {
      await userAPI.update(user.id, { isActive: !user.isActive });
      showToast?.('User updated', 'success');
      load();
    } catch (err) {
      showToast?.(err.message || 'Update failed', 'error');
    }
  };

  const removeUser = async (user) => {
    if (!window.confirm(`Delete user ${user.name}?`)) return;
    try {
      await userAPI.remove(user.id);
      showToast?.('User deleted', 'success');
      load();
    } catch (err) {
      showToast?.(err.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h2>Users</h2>
          <p>Registered complainants</p>
        </div>
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load()}
        />
        <button type="button" className="btn btn--outline" onClick={load}>
          Refresh
        </button>
      </div>

      {loading ? (
        <LoadingScreen />
      ) : (
        <div className="table-wrap panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>ID</th>
                <th>Joined</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.phone || '—'}</td>
                  <td>{u.studentId || '—'}</td>
                  <td>{format(new Date(u.createdAt), 'dd MMM yyyy')}</td>
                  <td>
                    <span className={`pill ${u.isActive ? 'pill--ok' : 'pill--off'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="actions">
                    <button type="button" className="btn btn--sm btn--ghost" onClick={() => toggleActive(u)}>
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button type="button" className="btn btn--sm btn--danger" onClick={() => removeUser(u)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && <div className="empty-state">No users found.</div>}
        </div>
      )}
    </div>
  );
}
