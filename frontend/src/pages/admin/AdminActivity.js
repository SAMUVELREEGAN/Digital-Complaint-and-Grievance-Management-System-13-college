import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { format } from 'date-fns';
import { reportAPI } from '../../services/endpoints';
import LoadingScreen from '../../components/LoadingScreen';

export default function AdminActivity() {
  const { showToast } = useOutletContext();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await reportAPI.activity({ limit: 100 });
      setActivities(res.data.activities || []);
    } catch (err) {
      showToast?.(err.message || 'Failed to load activity', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [load]);

  if (loading && activities.length === 0) return <LoadingScreen />;

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h2>Activity Log</h2>
          <p>Real-time feed of user and system actions</p>
        </div>
        <button type="button" className="btn btn--outline" onClick={load}>
          Refresh
        </button>
      </div>

      {activities.length === 0 ? (
        <div className="empty-state">No activity recorded yet.</div>
      ) : (
        <ul className="activity-list">
          {activities.map((a) => (
            <li key={a._id}>
              <div className="activity-list__dot" />
              <div>
                <strong>{a.action.replace(/_/g, ' ')}</strong>
                <p>{a.details}</p>
                <small>
                  {a.actor?.name || 'System'} ({a.actor?.role || '—'}) ·{' '}
                  {format(new Date(a.createdAt), 'dd MMM yyyy, hh:mm a')}
                </small>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
