import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { format } from 'date-fns';
import { notificationAPI } from '../services/endpoints';
import LoadingScreen from '../components/LoadingScreen';

export default function Notifications() {
  const { role, showToast, refreshNotifications } = useOutletContext();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await notificationAPI.list(role);
      setItems(res.data.notifications || []);
    } catch (err) {
      showToast?.(err.message || 'Failed to load notifications', 'error');
    } finally {
      setLoading(false);
    }
  }, [role, showToast]);

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [load]);

  const markAll = async () => {
    try {
      await notificationAPI.markAllRead(role);
      await load();
      refreshNotifications?.();
    } catch (err) {
      showToast?.(err.message || 'Failed', 'error');
    }
  };

  const markOne = async (id) => {
    try {
      await notificationAPI.markRead(id, role);
      await load();
      refreshNotifications?.();
    } catch (err) {
      showToast?.(err.message || 'Failed', 'error');
    }
  };

  if (loading) return <LoadingScreen message="Loading notifications..." />;

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h2>Notifications</h2>
          <p>Stay updated on complaint activity</p>
        </div>
        <button type="button" className="btn btn--outline" onClick={markAll}>
          Mark all read
        </button>
      </div>

      {items.length === 0 ? (
        <div className="empty-state">No notifications yet.</div>
      ) : (
        <ul className="notif-list">
          {items.map((n) => (
            <li key={n._id} className={n.isRead ? '' : 'is-unread'}>
              <div>
                <strong>{n.title}</strong>
                <p>{n.message}</p>
                <small>{format(new Date(n.createdAt), 'dd MMM yyyy, hh:mm a')}</small>
                {n.relatedComplaint && (
                  <div>
                    <Link to={`/${role}/complaints/${n.relatedComplaint._id || n.relatedComplaint}`}>
                      View complaint
                    </Link>
                  </div>
                )}
              </div>
              {!n.isRead && (
                <button type="button" className="btn btn--sm btn--ghost" onClick={() => markOne(n._id)}>
                  Mark read
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
