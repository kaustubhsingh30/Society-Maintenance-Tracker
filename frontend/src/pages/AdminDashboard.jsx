import React, { useState, useEffect } from 'react';
import { getAllComplaints, updateComplaintStatus, updateComplaintPriority, getNotices, createNotice, getDashboardMetrics } from '../api';

function AdminDashboard() {
  const [complaints, setComplaints] = useState([]);
  const [notices, setNotices] = useState([]);
  
  // Dashboard Metrics
  const [metrics, setMetrics] = useState({
    total: 0,
    status: { open: 0, inProgress: 0, resolved: 0 },
    overdue: 0
  });
  const [categoryCounts, setCategoryCounts] = useState({});

  // Filters State
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Notice Form State
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticeImportant, setNoticeImportant] = useState(false);
  const [noticeLoading, setNoticeLoading] = useState(false);
  const [noticeMsg, setNoticeMsg] = useState({ text: '', type: '' });

  // Status Change Dialog State
  const [selectedComplaint, setSelectedComplaint] = useState(null); // holds complaint object
  const [newStatus, setNewStatus] = useState('Open');
  const [statusNote, setStatusNote] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);

  // General UX
  const [expandedHistory, setExpandedHistory] = useState({});

  useEffect(() => {
    fetchMetrics();
    fetchNotices();
  }, []);

  useEffect(() => {
    fetchComplaints();
  }, [categoryFilter, statusFilter, fromDate, toDate]);

  const fetchMetrics = async () => {
    try {
      const res = await getDashboardMetrics();
      setMetrics(res.data.metrics);
      setCategoryCounts(res.data.categoryCounts);
    } catch (err) {
      console.error('Error fetching metrics:', err);
    }
  };

  const fetchNotices = async () => {
    try {
      const res = await getNotices();
      setNotices(res.data);
    } catch (err) {
      console.error('Error fetching notices:', err);
    }
  };

  const fetchComplaints = async () => {
    try {
      const filters = {
        category: categoryFilter,
        status: statusFilter,
        from: fromDate,
        to: toDate
      };
      const res = await getAllComplaints(filters);
      setComplaints(res.data);
    } catch (err) {
      console.error('Error fetching complaints:', err);
    }
  };

  const handleCreateNotice = async (e) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeContent.trim()) return;

    setNoticeLoading(true);
    setNoticeMsg({ text: '', type: '' });

    try {
      await createNotice({
        title: noticeTitle,
        content: noticeContent,
        isImportant: noticeImportant
      });

      setNoticeMsg({ text: 'Notice posted successfully!', type: 'success' });
      setNoticeTitle('');
      setNoticeContent('');
      setNoticeImportant(false);
      
      // Refresh notices
      fetchNotices();
    } catch (err) {
      setNoticeMsg({ text: 'Failed to post notice.', type: 'danger' });
    } finally {
      setNoticeLoading(false);
    }
  };

  const handlePriorityChange = async (id, priority) => {
    try {
      await updateComplaintPriority(id, { priority });
      // Update locally
      setComplaints(prev => prev.map(c => c.id === id ? { ...c, priority } : c));
      fetchMetrics();
    } catch (err) {
      alert('Failed to update priority');
    }
  };

  const openStatusModal = (complaint) => {
    setSelectedComplaint(complaint);
    setNewStatus(complaint.status);
    setStatusNote('');
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (!selectedComplaint) return;

    setStatusLoading(true);
    try {
      const res = await updateComplaintStatus(selectedComplaint.id, {
        status: newStatus,
        note: statusNote
      });

      // Update locally
      setComplaints(prev => prev.map(c => c.id === selectedComplaint.id ? res.data : c));
      setSelectedComplaint(null);
      
      // Refresh metrics
      fetchMetrics();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    } finally {
      setStatusLoading(false);
    }
  };

  const toggleHistory = (complaintId) => {
    setExpandedHistory(prev => ({
      ...prev,
      [complaintId]: !prev[complaintId]
    }));
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Open': return 'badge-status-open';
      case 'In Progress': return 'badge-status-in-progress';
      case 'Resolved': return 'badge-status-resolved';
      default: return '';
    }
  };

  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case 'Low': return 'badge-priority-low';
      case 'Medium': return 'badge-priority-medium';
      case 'High': return 'badge-priority-high';
      default: return '';
    }
  };

  const clearFilters = () => {
    setCategoryFilter('');
    setStatusFilter('');
    setFromDate('');
    setToDate('');
  };

  return (
    <div className="dashboard-grid">
      {/* Main Admin Management Area */}
      <div className="main-content">
        {/* Metrics Grid */}
        <div className="metrics-grid">
          <div className="glass-panel metric-card">
            <div className="metric-value">{metrics.total}</div>
            <div className="metric-label">Total Complaints</div>
          </div>
          <div className="glass-panel metric-card" style={{ borderColor: 'rgba(99, 102, 241, 0.3)' }}>
            <div className="metric-value" style={{ color: 'var(--color-primary)' }}>{metrics.status?.open || 0}</div>
            <div className="metric-label">Open</div>
          </div>
          <div className="glass-panel metric-card" style={{ borderColor: 'rgba(245, 158, 11, 0.3)' }}>
            <div className="metric-value" style={{ color: 'var(--color-warning)' }}>{metrics.status?.inProgress || 0}</div>
            <div className="metric-label">In Progress</div>
          </div>
          <div className="glass-panel metric-card overdue">
            <div className="metric-value">{metrics.overdue || 0}</div>
            <div className="metric-label">Overdue (&gt;5 Days)</div>
          </div>
        </div>

        {/* Category breakdown drawer */}
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>Category Breakdown</h4>
          <div className="cat-breakdown-grid">
            {Object.entries(categoryCounts).map(([cat, count]) => (
              <div key={cat} className="cat-metric-item">
                <div className="cat-metric-value">{count}</div>
                <div className="cat-metric-name">{cat}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="glass-panel filters-panel">
          <div className="filter-item">
            <label htmlFor="filter-cat">Category</label>
            <select
              id="filter-cat"
              className="form-control"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              <option value="Plumbing">Plumbing</option>
              <option value="Electrical">Electrical</option>
              <option value="Security">Security</option>
              <option value="Cleanliness">Cleanliness</option>
              <option value="Parking">Parking</option>
              <option value="Lift">Lift</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="filter-item">
            <label htmlFor="filter-status">Status</label>
            <select
              id="filter-status"
              className="form-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          <div className="filter-item">
            <label htmlFor="filter-from">From Date</label>
            <input
              id="filter-from"
              type="date"
              className="form-control"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="filter-item">
            <label htmlFor="filter-to">To Date</label>
            <input
              id="filter-to"
              type="date"
              className="form-control"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          <button className="btn btn-secondary" onClick={clearFilters} style={{ padding: '0.65rem 1.2rem', height: '42px' }}>
            Reset
          </button>
        </div>

        {/* Complaints Triage Section */}
        <div>
          <div className="section-header">
            <h2>Triage Complaints ({complaints.length})</h2>
          </div>

          {complaints.length === 0 ? (
            <div className="glass-panel empty-state">
              <h3>No complaints found</h3>
              <p>Try resetting the filters or check back later.</p>
            </div>
          ) : (
            <div className="complaints-list">
              {complaints.map((comp) => (
                <div key={comp.id} className={`glass-panel complaint-card ${comp.isOverdue ? 'overdue-flagged' : ''}`}>
                  
                  {comp.isOverdue && (
                    <div className="overdue-banner">Overdue</div>
                  )}

                  <div className="complaint-card-header">
                    <div className="complaint-meta">
                      <div className="complaint-title-row">
                        <span className="complaint-category">{comp.category}</span>
                        <div className="complaint-badges">
                          <span className={`badge ${getStatusBadgeClass(comp.status)}`}>{comp.status}</span>
                          <span className={`badge ${getPriorityBadgeClass(comp.priority)}`}>{comp.priority}</span>
                        </div>
                      </div>
                      <span className="complaint-flat">
                        Resident: <strong>{comp.resident?.name}</strong> (Flat {comp.resident?.flatNumber})
                      </span>
                      <span className="complaint-date">Registered: {new Date(comp.createdAt).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className={`complaint-content ${comp.photoUrl ? 'has-photo' : ''}`}>
                    <p className="complaint-text">{comp.description}</p>
                    
                    {comp.photoUrl && (
                      <div className="complaint-photo-container">
                        <img
                          src={`http://localhost:5000${comp.photoUrl}`}
                          alt="Complaint attachment"
                          className="complaint-photo"
                          onClick={() => window.open(`http://localhost:5000${comp.photoUrl}`, '_blank')}
                        />
                      </div>
                    )}
                  </div>

                  {/* Admin operations actions */}
                  <div className="complaint-actions">
                    <div className="action-select-wrapper">
                      <label htmlFor={`priority-${comp.id}`}>Priority:</label>
                      <select
                        id={`priority-${comp.id}`}
                        className="form-control"
                        style={{ padding: '0.3rem 0.5rem', fontSize: '0.85rem', width: '110px' }}
                        value={comp.priority}
                        onChange={(e) => handlePriorityChange(comp.id, e.target.value)}
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                      </select>
                    </div>

                    <button className="btn btn-primary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.85rem' }} onClick={() => openStatusModal(comp)}>
                      Update Status
                    </button>
                  </div>

                  {/* History Timeline */}
                  <div>
                    <div className="history-toggle" onClick={() => toggleHistory(comp.id)}>
                      <span>{expandedHistory[comp.id] ? '▼' : '▶'}</span>
                      <span>History Log ({comp.history?.length || 0})</span>
                    </div>

                    {expandedHistory[comp.id] && (
                      <div className="history-timeline">
                        {comp.history?.map((hist, idx) => (
                          <div key={idx} className="timeline-item">
                            <div className={`timeline-dot status-${hist.status.replace(' ', '-')}`}></div>
                            <div className="timeline-details">
                              <span className="timeline-header">
                                Status changed to <strong>{hist.status}</strong> by {hist.changedBy?.name || 'System'} ({hist.changedBy?.role || 'user'})
                              </span>
                              <span className="timeline-time">{new Date(hist.changedAt).toLocaleString()}</span>
                              {hist.note && <div className="timeline-note">{hist.note}</div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sidebar - Notice and Board Controls */}
      <div className="sidebar">
        {/* Post Notice Form */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>📢 Post Notice</h3>
          
          {noticeMsg.text && (
            <div style={{
              background: noticeMsg.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(244, 63, 94, 0.1)',
              border: `1px solid ${noticeMsg.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`,
              color: noticeMsg.type === 'success' ? '#10b981' : '#f43f5e',
              padding: '0.6rem',
              borderRadius: '6px',
              marginBottom: '1rem',
              fontSize: '0.85rem'
            }}>
              {noticeMsg.text}
            </div>
          )}

          <form onSubmit={handleCreateNotice}>
            <div className="form-group">
              <label htmlFor="notice-title">Title</label>
              <input
                id="notice-title"
                type="text"
                className="form-control"
                placeholder="e.g. Scheduled Power Outage"
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="notice-content">Message</label>
              <textarea
                id="notice-content"
                className="form-control"
                rows="3"
                placeholder="Details of the notice..."
                value={noticeContent}
                onChange={(e) => setNoticeContent(e.target.value)}
                required
              />
            </div>

            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <input
                id="notice-important"
                type="checkbox"
                checked={noticeImportant}
                onChange={(e) => setNoticeImportant(e.target.checked)}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
              <label htmlFor="notice-important" style={{ margin: 0, cursor: 'pointer' }}>Mark as Important (Sends Emails)</label>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={noticeLoading}>
              {noticeLoading ? 'Posting...' : 'Post Notice'}
            </button>
          </form>
        </div>

        {/* notices List Readonly for Admins */}
        <div className="glass-panel notice-board">
          <h3>📢 Active Notices ({notices.length})</h3>
          <div className="notice-list" style={{ marginTop: '1rem' }}>
            {notices.map((notice) => (
              <div key={notice._id} className={`notice-item ${notice.isImportant ? 'important' : ''}`}>
                <div className="notice-title-row">
                  <span className="notice-title">{notice.title}</span>
                  {notice.isImportant && <span className="notice-badge">Important</span>}
                </div>
                <div className="notice-meta">
                  Posted by {notice.author?.name || 'Admin'} • {new Date(notice.createdAt).toLocaleDateString()}
                </div>
                <div className="notice-body">{notice.content}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Glassmorphic Update Status Modal */}
      {selectedComplaint && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Update Complaint Status</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                Category: {selectedComplaint.category} | Flat: {selectedComplaint.resident?.flatNumber}
              </p>
            </div>

            <form onSubmit={handleStatusSubmit}>
              <div className="form-group">
                <label htmlFor="modal-status">New Status</label>
                <select
                  id="modal-status"
                  className="form-control"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved (Closes complaint)</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="modal-note">Status Audit Note / Update Message</label>
                <textarea
                  id="modal-note"
                  className="form-control"
                  rows="3"
                  placeholder="Provide details about the status update (e.g. plumber assigned, parts ordered)..."
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setSelectedComplaint(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={statusLoading}>
                  {statusLoading ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
