import React, { useState, useEffect, useRef } from 'react';
import { getMyComplaints, createComplaint, getNotices } from '../api';

function ResidentDashboard() {
  const [complaints, setComplaints] = useState([]);
  const [notices, setNotices] = useState([]);
  
  // Form State
  const [category, setCategory] = useState('Plumbing');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  
  // UX State
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [expandedHistory, setExpandedHistory] = useState({}); // complaintId: boolean
  
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [complaintsRes, noticesRes] = await Promise.all([
        getMyComplaints(),
        getNotices()
      ]);
      setComplaints(complaintsRes.data);
      setNotices(noticesRes.data);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    if (!description.trim()) return;

    setLoading(true);
    setMessage({ text: '', type: '' });

    const formData = new FormData();
    formData.append('category', category);
    formData.append('description', description);
    if (photo) {
      formData.append('photo', photo);
    }

    try {
      await createComplaint(formData);
      setMessage({ text: 'Complaint submitted successfully!', type: 'success' });
      
      // Reset form
      setCategory('Plumbing');
      setDescription('');
      setPhoto(null);
      setPhotoPreview('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      
      // Refresh complaints list
      const complaintsRes = await getMyComplaints();
      setComplaints(complaintsRes.data);
    } catch (err) {
      setMessage({ text: err.response?.data?.message || 'Failed to submit complaint.', type: 'danger' });
    } finally {
      setLoading(false);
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

  return (
    <div className="dashboard-grid">
      {/* Main Content Area */}
      <div className="main-content">
        {/* Raise a complaint */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h2 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '1.75rem' }}>✍️</span> Raise a New Complaint
          </h2>

          {message.text && (
            <div style={{
              background: message.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(244, 63, 94, 0.1)',
              border: `1px solid ${message.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`,
              color: message.type === 'success' ? '#10b981' : '#f43f5e',
              padding: '0.75rem',
              borderRadius: '8px',
              marginBottom: '1.5rem',
              fontSize: '0.9rem',
              fontWeight: '500'
            }}>
              {message.text}
            </div>
          )}

          <form onSubmit={handleSubmitComplaint}>
            <div className="form-group">
              <label htmlFor="comp-category">Complaint Category</label>
              <select
                id="comp-category"
                className="form-control"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Plumbing">Plumbing</option>
                <option value="Electrical">Electrical</option>
                <option value="Security">Security</option>
                <option value="Cleanliness">Cleanliness</option>
                <option value="Parking">Parking</option>
                <option value="Lift">Lift</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="comp-desc">Detailed Description</label>
              <textarea
                id="comp-desc"
                className="form-control"
                rows="4"
                placeholder="Please explain the issue in detail, specifying location or landmarks if applicable..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="comp-photo">Upload Proof (Optional Photo)</label>
              <input
                id="comp-photo"
                type="file"
                className="form-control"
                accept="image/*"
                ref={fileInputRef}
                onChange={handlePhotoChange}
                style={{ padding: '0.55rem' }}
              />
              {photoPreview && (
                <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Selected Image Preview:</span>
                  <img
                    src={photoPreview}
                    alt="Preview"
                    style={{ width: '120px', height: '120px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border-color)' }}
                  />
                </div>
              )}
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: '0.5rem' }}>
              {loading ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </form>
        </div>

        {/* Complaints Raised */}
        <div>
          <h2 style={{ marginBottom: '1.25rem' }}>My Registered Complaints ({complaints.length})</h2>
          
          {complaints.length === 0 ? (
            <div className="glass-panel empty-state">
              <h3>No complaints raised yet</h3>
              <p>When you register a maintenance issue, it will appear here with its status log.</p>
            </div>
          ) : (
            <div className="complaints-list">
              {complaints.map((comp) => (
                <div key={comp.id} className="glass-panel complaint-card">
                  <div className="complaint-card-header">
                    <div className="complaint-meta">
                      <div className="complaint-title-row">
                        <span className="complaint-category">{comp.category}</span>
                        <div className="complaint-badges">
                          <span className={`badge ${getStatusBadgeClass(comp.status)}`}>{comp.status}</span>
                          <span className={`badge ${getPriorityBadgeClass(comp.priority)}`}>{comp.priority} Priority</span>
                        </div>
                      </div>
                      <span className="complaint-date">Raised on: {new Date(comp.createdAt).toLocaleString()}</span>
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

                  {/* Expand History Timeline */}
                  <div>
                    <div className="history-toggle" onClick={() => toggleHistory(comp.id)}>
                      <span>{expandedHistory[comp.id] ? '▼' : '▶'}</span>
                      <span>{expandedHistory[comp.id] ? 'Hide Status Log' : 'View Status History'} ({comp.history?.length || 0})</span>
                    </div>

                    {expandedHistory[comp.id] && (
                      <div className="history-timeline">
                        {comp.history?.map((hist, idx) => (
                          <div key={idx} className="timeline-item">
                            <div className={`timeline-dot status-${hist.status.replace(' ', '-')}`}></div>
                            <div className="timeline-details">
                              <span className="timeline-header">
                                Status changed to <strong style={{ textTransform: 'capitalize' }}>{hist.status}</strong> by {hist.changedBy?.name || 'System'} ({hist.changedBy?.role || 'user'})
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

      {/* Sidebar Area (Notice Board) */}
      <div className="sidebar">
        <div className="glass-panel notice-board">
          <div className="notice-board-header">
            <h3>📢 Notice Board</h3>
          </div>

          {notices.length === 0 ? (
            <div className="empty-state" style={{ padding: '1.5rem 0' }}>
              <p>No notices posted yet.</p>
            </div>
          ) : (
            <div className="notice-list">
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
          )}
        </div>
      </div>
    </div>
  );
}

export default ResidentDashboard;
