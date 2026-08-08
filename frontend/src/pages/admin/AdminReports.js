import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { reportAPI } from '../../services/endpoints';
import LoadingScreen from '../../components/LoadingScreen';

const COLORS = ['#0f766e', '#0284c7', '#d97706', '#dc2626', '#7c3aed', '#64748b'];

export default function AdminReports() {
  const { showToast } = useOutletContext();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await reportAPI.analytics();
      setAnalytics(res.data.analytics);
    } catch (err) {
      showToast?.(err.message || 'Failed to load reports', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [load]);

  if (loading && !analytics) return <LoadingScreen message="Loading reports..." />;
  if (!analytics) return <div className="empty-state">No analytics available.</div>;

  const statusData = (analytics.byStatus || []).map((s) => ({ name: s._id, value: s.count }));
  const deptData = (analytics.byDepartment || []).map((d) => ({ name: d._id || 'N/A', count: d.count }));
  const monthlyData = (analytics.monthly || []).map((m) => ({
    name: `${m._id.month}/${m._id.year}`,
    total: m.count,
    resolved: m.resolved,
  }));

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h2>Reports & Analytics</h2>
          <p>Monitor resolution performance and complaint distribution</p>
        </div>
        <button type="button" className="btn btn--outline" onClick={load}>
          Refresh
        </button>
      </div>

      <div className="stat-grid">
        <div className="stat-card stat-card--teal">
          <span>Avg Resolution Time</span>
          <strong>{(analytics.avgResolutionHours || 0).toFixed(1)}h</strong>
        </div>
        <div className="stat-card stat-card--amber">
          <span>Avg Feedback Rating</span>
          <strong>
            {(analytics.feedback?.avgRating || 0).toFixed(1)}/5
          </strong>
        </div>
        <div className="stat-card stat-card--blue">
          <span>Feedback Count</span>
          <strong>{analytics.feedback?.count || 0}</strong>
        </div>
      </div>

      <div className="charts-grid">
        <div className="panel">
          <h3>By Status</h3>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" outerRadius={90} label>
                  {statusData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <h3>By Department</h3>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={deptData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#0f766e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel panel--full">
          <h3>Monthly Trend</h3>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="total" fill="#0284c7" name="Submitted" radius={[6, 6, 0, 0]} />
                <Bar dataKey="resolved" fill="#059669" name="Resolved" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
