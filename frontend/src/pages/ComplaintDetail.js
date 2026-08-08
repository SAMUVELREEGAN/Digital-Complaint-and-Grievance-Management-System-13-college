import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { complaintAPI, userAPI } from '../services/endpoints';
import { UPLOAD_BASE } from '../config';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import LoadingScreen from '../components/LoadingScreen';

export default function ComplaintDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role, showToast, refreshNotifications } = useOutletContext();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [remark, setRemark] = useState('');
  const [staffList, setStaffList] = useState([]);
  const [assignedTo, setAssignedTo] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ rating: 5, comment: '' });

  const load = useCallback(async () => {
    try {
      const res = await complaintAPI.get(id, role);
      setComplaint(res.data.complaint);
      setStatus(res.data.complaint.status);
      setAssignedTo(res.data.complaint.assignedTo?._id || '');
    } catch (err) {
      showToast?.(err.message || 'Failed to load complaint', 'error');
      navigate(`/${role}/complaints`);
    } finally {
      setLoading(false);
    }
  }, [id, role, showToast, navigate]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (role !== 'admin') return;
    userAPI.staff().then((res) => setStaffList(res.data.staff || [])).catch(() => {});
  }, [role]);

  const updateStatus = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await complaintAPI.updateStatus(id, { status, remark }, role);
      setComplaint(res.data.complaint);
      setRemark('');
      showToast?.('Status updated', 'success');
      refreshNotifications?.();
    } catch (err) {
      showToast?.(err.message || 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const assignComplaint = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await complaintAPI.assign(id, { assignedTo: assignedTo || null }, role);
      setComplaint(res.data.complaint);
      showToast?.('Assignment updated', 'success');
    } catch (err) {
      showToast?.(err.message || 'Assignment failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const addRemark = async (e) => {
    e.preventDefault();
    if (!remark.trim()) return;
    setSaving(true);
    try {
      const res = await complaintAPI.addRemark(id, { remark }, role);
      setComplaint(res.data.complaint);
      setRemark('');
      showToast?.('Remark added', 'success');
      refreshNotifications?.();
    } catch (err) {
      showToast?.(err.message || 'Failed to add remark', 'error');
    } finally {
      setSaving(false);
    }
  };

  const submitFeedback = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await complaintAPI.feedback(id, feedback, role);
      setComplaint(res.data.complaint);
      showToast?.('Thank you for your feedback', 'success');
    } catch (err) {
      showToast?.(err.message || 'Feedback failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingScreen message="Loading complaint..." />;
  if (!complaint) return null;

  const canManage = role === 'admin' || role === 'staff';
  const canFeedback =
    role === 'user' &&
    ['Resolved', 'Closed'].includes(complaint.status) &&
    !complaint.feedback?.rating;

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <Link to={`/${role}/complaints`} className="back-link">
            ← Back to list
          </Link>
          <h2>{complaint.referenceNumber}</h2>
          <p>{complaint.title}</p>
        </div>
        <div className="header-badges">
          <StatusBadge status={complaint.status} />
          <PriorityBadge priority={complaint.priority} />
        </div>
      </div>

      <div className="detail-grid">
        <div className="panel">
          <h3>Details</h3>
          <dl className="detail-list">
            <div>
              <dt>Category</dt>
              <dd>{complaint.category?.name}</dd>
            </div>
            <div>
              <dt>Department</dt>
              <dd>{complaint.department?.name}</dd>
            </div>
            <div>
              <dt>Submitted By</dt>
              <dd>
                {complaint.submittedBy?.name}
                <br />
                <small>{complaint.submittedBy?.email}</small>
              </dd>
            </div>
            <div>
              <dt>Assigned To</dt>
              <dd>{complaint.assignedTo?.name || 'Unassigned'}</dd>
            </div>
            <div>
              <dt>Submitted On</dt>
              <dd>{format(new Date(complaint.createdAt), 'dd MMM yyyy, hh:mm a')}</dd>
            </div>
          </dl>

          <h4>Description</h4>
          <p className="body-text">{complaint.description}</p>

          {complaint.attachments?.length > 0 && (
            <>
              <h4>Attachments</h4>
              <ul className="file-list">
                {complaint.attachments.map((f) => (
                  <li key={f.filename}>
                    <a href={`${UPLOAD_BASE}/${f.filename}`} target="_blank" rel="noreferrer">
                      {f.originalName}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}

          {complaint.feedback?.rating && (
            <>
              <h4>User Feedback</h4>
              <p>
                Rating: <strong>{complaint.feedback.rating}/5</strong>
              </p>
              {complaint.feedback.comment && <p className="body-text">{complaint.feedback.comment}</p>}
            </>
          )}
        </div>

        <div className="stack">
          <div className="panel">
            <h3>Status Timeline</h3>
            <ul className="timeline">
              {(complaint.statusHistory || []).map((h, idx) => (
                <li key={`${h.status}-${idx}`}>
                  <strong>{h.status}</strong>
                  <span>{h.remark}</span>
                  <small>
                    {h.updatedBy?.name || 'System'} ·{' '}
                    {format(new Date(h.updatedAt), 'dd MMM yyyy, hh:mm a')}
                  </small>
                </li>
              ))}
            </ul>
          </div>

          {complaint.staffRemarks?.length > 0 && (
            <div className="panel">
              <h3>Staff Remarks</h3>
              <ul className="remark-list">
                {complaint.staffRemarks.map((r, idx) => (
                  <li key={idx}>
                    <p>{r.remark}</p>
                    <small>
                      {r.addedBy?.name} · {format(new Date(r.createdAt), 'dd MMM yyyy')}
                    </small>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {canManage && (
            <div className="panel">
              <h3>Update Status</h3>
              <form className="form-stack" onSubmit={updateStatus}>
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  {['Pending', 'In Progress', 'Under Review', 'Resolved', 'Rejected', 'Closed'].map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    )
                  )}
                </select>
                <textarea
                  rows={3}
                  placeholder="Remark (optional for status update)"
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                />
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  Update Status
                </button>
              </form>

              {role === 'admin' && (
                <form className="form-stack" onSubmit={assignComplaint} style={{ marginTop: '1rem' }}>
                  <label>Assign Staff</label>
                  <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
                    <option value="">Unassigned</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.email})
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="btn btn--outline" disabled={saving}>
                    Save Assignment
                  </button>
                </form>
              )}

              <form className="form-stack" onSubmit={addRemark} style={{ marginTop: '1rem' }}>
                <label>Add Remark Only</label>
                <textarea
                  rows={2}
                  placeholder="Add a remark without changing status"
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                />
                <button type="submit" className="btn btn--outline" disabled={saving}>
                  Add Remark
                </button>
              </form>
            </div>
          )}

          {canFeedback && (
            <div className="panel">
              <h3>Share Feedback</h3>
              <form className="form-stack" onSubmit={submitFeedback}>
                <label>Rating</label>
                <select
                  value={feedback.rating}
                  onChange={(e) => setFeedback({ ...feedback, rating: Number(e.target.value) })}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
                <textarea
                  rows={3}
                  placeholder="Optional comment"
                  value={feedback.comment}
                  onChange={(e) => setFeedback({ ...feedback, comment: e.target.value })}
                />
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  Submit Feedback
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
