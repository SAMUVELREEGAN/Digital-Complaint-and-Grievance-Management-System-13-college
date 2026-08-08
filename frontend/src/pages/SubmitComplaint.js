import React, { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { categoryAPI, complaintAPI, departmentAPI } from '../services/endpoints';

export default function SubmitComplaint() {
  const { role, showToast, refreshNotifications } = useOutletContext();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    department: '',
    priority: 'Medium',
  });
  const [files, setFiles] = useState([]);

  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [catRes, deptRes] = await Promise.all([
          categoryAPI.list(role),
          departmentAPI.list(role),
        ]);
        setCategories(catRes.data.categories || []);
        setDepartments(deptRes.data.departments || []);
      } catch (err) {
        showToast?.(err.message || 'Failed to load form data', 'error');
      }
    };
    loadMeta();
  }, [role, showToast]);

  const onCategoryChange = (categoryId) => {
    const cat = categories.find((c) => c._id === categoryId);
    setForm((prev) => ({
      ...prev,
      category: categoryId,
      department: cat?.department?._id || cat?.department || prev.department,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      files.forEach((f) => fd.append('attachments', f));

      const res = await complaintAPI.create(fd, role);
      showToast?.('Complaint submitted successfully', 'success');
      refreshNotifications?.();
      navigate(`/user/complaints/${res.data.complaint._id}`);
    } catch (err) {
      showToast?.(err.message || 'Failed to submit complaint', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h2>Submit Complaint</h2>
          <p>Describe your grievance clearly. A unique reference number will be generated.</p>
        </div>
      </div>

      <form className="panel form-grid" onSubmit={handleSubmit}>
        <div className="form-field form-field--full">
          <label htmlFor="title">Title</label>
          <input
            id="title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Brief summary of the issue"
          />
        </div>

        <div className="form-field form-field--full">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            required
            rows={5}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Provide details, location, and any relevant context"
          />
        </div>

        <div className="form-field">
          <label htmlFor="category">Category</label>
          <select
            id="category"
            required
            value={form.category}
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            <option value="">Select category</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="department">Department</label>
          <select
            id="department"
            required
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

        <div className="form-field">
          <label htmlFor="priority">Priority</label>
          <select
            id="priority"
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
          >
            {['Low', 'Medium', 'High', 'Urgent'].map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field form-field--full">
          <label htmlFor="attachments">Supporting Documents</label>
          <input
            id="attachments"
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx"
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
          />
          <small className="hint">Images, PDF, or Word docs up to 5MB each (max 5 files)</small>
        </div>

        <div className="form-actions form-field--full">
          <button type="submit" className="btn btn--primary" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </div>
      </form>
    </div>
  );
}
