import React from 'react';
import { STATUS_COLORS, PRIORITY_COLORS } from '../config';

export function StatusBadge({ status }) {
  return (
    <span className="badge" style={{ '--badge': STATUS_COLORS[status] || '#64748b' }}>
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  return (
    <span className="badge badge--outline" style={{ '--badge': PRIORITY_COLORS[priority] || '#64748b' }}>
      {priority}
    </span>
  );
}
