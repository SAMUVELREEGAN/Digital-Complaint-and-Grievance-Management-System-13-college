import React from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiShield, FiClock, FiBarChart2, FiMessageSquare } from 'react-icons/fi';
import './Landing.css';

export default function Landing() {
  return (
    <div className="landing">
      <div className="landing__bg" aria-hidden="true" />

      <header className="landing__nav">
        <Link to="/" className="landing__logo">
          CampusVoice
        </Link>
        <nav>
          <Link to="/login">User Login</Link>
          <Link to="/staff/login">Staff</Link>
          <Link to="/admin/login" className="btn btn--primary btn--sm">
            Admin
          </Link>
        </nav>
      </header>

      <section className="landing__hero">
        <div className="landing__hero-copy">
          <p className="landing__eyebrow">Digital Complaint & Grievance Management</p>
          <h1 className="landing__brand">CampusVoice</h1>
          <p className="landing__tagline">
            Submit, track, and resolve institutional grievances with transparency — from registration
            to resolution in one secure platform.
          </p>
          <div className="landing__cta">
            <Link to="/register" className="btn btn--primary">
              Get Started <FiArrowRight />
            </Link>
            <Link to="/login" className="btn btn--outline">
              Sign In
            </Link>
          </div>
        </div>
        <div className="landing__hero-visual" aria-hidden="true">
          <div className="landing__panel">
            <span className="landing__ref">CGMS-2026-482913</span>
            <strong>Hostel water supply issue</strong>
            <em>In Progress</em>
            <div className="landing__timeline">
              <i className="done" />
              <i className="done" />
              <i className="active" />
              <i />
            </div>
          </div>
        </div>
      </section>

      <section className="landing__features">
        <article>
          <FiMessageSquare />
          <h3>Centralized Complaints</h3>
          <p>Register academics, hostel, transport, and infrastructure issues with unique reference numbers.</p>
        </article>
        <article>
          <FiClock />
          <h3>Real-time Tracking</h3>
          <p>Follow status updates and staff remarks as your grievance moves toward resolution.</p>
        </article>
        <article>
          <FiShield />
          <h3>Role-based Access</h3>
          <p>Secure JWT authentication for users, department staff, and administrators.</p>
        </article>
        <article>
          <FiBarChart2 />
          <h3>Reports & Insights</h3>
          <p>Monitor resolution metrics, department workload, and user feedback from one panel.</p>
        </article>
      </section>

      <footer className="landing__footer">
        <span>CampusVoice — Digital Complaint and Grievance Management System</span>
      </footer>
    </div>
  );
}
