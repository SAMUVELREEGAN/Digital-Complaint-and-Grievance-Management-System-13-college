import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import { complaintAPI } from '../services/endpoints';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import LoadingScreen from '../components/LoadingScreen';

export default function ComplaintList() {
  const { role, showToast } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const [complaints, setComplaints] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const status = searchParams.get('status') || '';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await complaintAPI.list(
        { status: status || undefined, search: search || undefined, limit: 50 },
        role
      );
      setComplaints(res.data.complaints || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      showToast?.(err.message || 'Failed to load complaints', 'error');
    } finally {
      setLoading(false);
    }
  }, [role, status, search, showToast]);

  useEffect(() => {
    load();
    if (role === 'admin' || role === 'staff') {
      const id = setInterval(load, 20000);
      return () => clearInterval(id);
    }
    return undefined;
  }, [load, role]);

  const onFilterStatus = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set('status', value);
    else next.delete('status');
    setSearchParams(next);
  };

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h2>{role === 'user' ? 'My Complaints' : 'Complaints'}</h2>
          <p>{total} total record{total === 1 ? '' : 's'}</p>
        </div>
        {role === 'user' && (
          <Link to="/user/complaints/new" className="btn btn--primary">
            New Complaint
          </Link>
        )}
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search by title or reference..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load()}
        />
        <select value={status} onChange={(e) => onFilterStatus(e.target.value)}>
          <option value="">All statuses</option>
          {['Pending', 'In Progress', 'Under Review', 'Resolved', 'Rejected', 'Closed'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn--outline" onClick={load}>
          Refresh
        </button>
      </div>

      {loading && complaints.length === 0 ? (
        <LoadingScreen message="Loading complaints..." />
      ) : complaints.length === 0 ? (
        <div className="empty-state">No complaints found.</div>
      ) : (
        <div className="table-wrap panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                {role !== 'user' && <th>User</th>}
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map((c) => (
                <tr key={c._id}>
                  <td>
                    <Link to={`/${role}/complaints/${c._id}`}>{c.referenceNumber}</Link>
                  </td>
                  <td>{c.title}</td>
                  {role !== 'user' && <td>{c.submittedBy?.name || '—'}</td>}
                  <td>{c.category?.name || '—'}</td>
                  <td>
                    <PriorityBadge priority={c.priority} />
                  </td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td>{format(new Date(c.createdAt), 'dd MMM yyyy')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
