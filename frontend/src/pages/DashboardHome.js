import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { format } from 'date-fns';
import { reportAPI } from '../services/endpoints';
import { StatusBadge } from '../components/Badges';
import LoadingScreen from '../components/LoadingScreen';

export default function DashboardHome() {
  const { role, showToast } = useOutletContext();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await reportAPI.dashboard(role);
      setData(res.data);
    } catch (err) {
      showToast?.(err.message || 'Failed to load dashboard', 'error');
    } finally {
      setLoading(false);
    }
  }, [role, showToast]);

  useEffect(() => {
    setLoading(true);
    load();
    // Admin polls so user actions appear without manual refresh
    if (role === 'admin' || role === 'staff') {
      const id = setInterval(load, 20000);
      return () => clearInterval(id);
    }
    return undefined;
  }, [load, role]);

  if (loading && !data) return <LoadingScreen message="Loading dashboard..." />;
  if (!data) return <div className="empty-state">Unable to load dashboard.</div>;

  const { stats, recentComplaints } = data;

  const cards = [
    { label: 'Total Complaints', value: stats.total, tone: 'teal' },
    { label: 'Open', value: stats.open, tone: 'amber' },
    { label: 'Pending', value: stats.pending, tone: 'orange' },
    { label: 'In Progress', value: stats.inProgress, tone: 'blue' },
    { label: 'Resolved', value: stats.resolved, tone: 'green' },
    { label: 'Rejected', value: stats.rejected, tone: 'red' },
  ];

  if (role === 'admin') {
    cards.push(
      { label: 'Users', value: stats.users, tone: 'slate' },
      { label: 'Staff', value: stats.staff, tone: 'slate' }
    );
  }

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h2>Dashboard</h2>
          <p>Overview of grievance activity</p>
        </div>
        {role === 'user' && (
          <Link to="/user/complaints/new" className="btn btn--primary">
            Submit Complaint
          </Link>
        )}
      </div>

      <div className="stat-grid">
        {cards.map((card) => (
          <div key={card.label} className={`stat-card stat-card--${card.tone}`}>
            <span>{card.label}</span>
            <strong>{card.value}</strong>
          </div>
        ))}
      </div>

      <div className="panel">
        <div className="panel__head">
          <h3>Recent Complaints</h3>
          <Link to={`/${role}/complaints`}>View all</Link>
        </div>
        {recentComplaints?.length === 0 ? (
          <div className="empty-state">No complaints yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Title</th>
                  {role !== 'user' && <th>Submitted By</th>}
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentComplaints.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <Link to={`/${role}/complaints/${c._id}`}>{c.referenceNumber}</Link>
                    </td>
                    <td>{c.title}</td>
                    {role !== 'user' && <td>{c.submittedBy?.name || '—'}</td>}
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
    </div>
  );
}
