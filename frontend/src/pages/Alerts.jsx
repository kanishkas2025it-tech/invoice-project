import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { alertAPI } from '../services/api';
import { AlertTriangle, CheckCircle, ShieldAlert, Filter, Eye, RefreshCw } from 'lucide-react';

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchAlerts();
  }, [severityFilter, statusFilter]);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const res = await alertAPI.list({
        severity: severityFilter || undefined,
        status: statusFilter || undefined,
      });
      setAlerts(res.data);
    } catch (err) {
      console.error('Error fetching alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (alertId, newStatus) => {
    try {
      await alertAPI.updateStatus(alertId, newStatus);
      await fetchAlerts();
    } catch (err) {
      alert('Failed to update alert status');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 800 }}>
          Security & Fraud Alert Management
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.925rem' }}>
          Real-time incident response log for automated risk flags & anomaly triggers ({alerts.length} Incidents)
        </p>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ minWidth: '180px' }}>
            <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.2rem' }}>Severity Tier</label>
            <select className="form-control" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
              <option value="">All Severities</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          <div style={{ minWidth: '180px' }}>
            <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.2rem' }}>Incident Status</label>
            <select className="form-control" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="NEW">New Unhandled</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="RESOLVED">Resolved</option>
              <option value="FALSE_POSITIVE">False Positive</option>
            </select>
          </div>

          <button onClick={fetchAlerts} className="btn btn-secondary" style={{ marginTop: 'auto' }}>
            <RefreshCw size={16} /> Refresh Alerts
          </button>
        </div>
      </div>

      {/* Alerts Table */}
      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Vendor</th>
                <th>Amount</th>
                <th>Risk Score</th>
                <th>Severity</th>
                <th>Primary Detection Factor</th>
                <th>Date Logged</th>
                <th>Status</th>
                <th>Resolve Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '2rem' }}>
                    <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite' }} />
                  </td>
                </tr>
              ) : alerts.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                    No security alerts found matching the active filter.
                  </td>
                </tr>
              ) : (
                alerts.map((alt) => (
                  <tr key={alt.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--accent-primary)' }}>
                      {alt.invoice_number}
                    </td>
                    <td style={{ fontWeight: 500 }}>{alt.vendor_name}</td>
                    <td style={{ fontWeight: 700 }}>${alt.total_amount?.toLocaleString()}</td>
                    <td>
                      <span style={{ fontWeight: 800, color: alt.risk_score >= 75 ? '#ef4444' : '#f97316' }}>
                        {alt.risk_score}/100
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${alt.severity?.toLowerCase()}`}>
                        {alt.severity}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxW: '320px' }}>
                      {alt.reason}
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(alt.created_at).toLocaleString()}
                    </td>
                    <td>
                      <span className={`badge badge-${alt.status === 'NEW' ? 'pending' : (alt.status === 'RESOLVED' ? 'approved' : 'review')}`}>
                        {alt.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          onClick={() => navigate(`/invoices/${alt.invoice_id}`)}
                          className="btn btn-secondary"
                          style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem' }}
                          title="Inspect Invoice"
                        >
                          <Eye size={14} />
                        </button>
                        <select
                          className="form-control"
                          style={{ padding: '0.2rem 0.4rem', fontSize: '0.75rem', width: 'auto' }}
                          value={alt.status}
                          onChange={(e) => handleStatusChange(alt.id, e.target.value)}
                        >
                          <option value="NEW">New</option>
                          <option value="UNDER_REVIEW">Under Review</option>
                          <option value="RESOLVED">Resolved</option>
                          <option value="FALSE_POSITIVE">False Positive</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
