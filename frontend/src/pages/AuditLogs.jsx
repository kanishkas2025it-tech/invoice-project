import React, { useState, useEffect } from 'react';
import { auditAPI } from '../services/api';
import { History, Search, RefreshCw, ShieldAlert, User, Clock, FileText } from 'lucide-react';

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await auditAPI.getLogs(100);
      setLogs(res.data || []);
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
      setError('Failed to load system audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter((log) => {
    const term = searchTerm.toLowerCase();
    return (
      (log.action || '').toLowerCase().includes(term) ||
      (log.user_email || '').toLowerCase().includes(term) ||
      (log.invoice_number || '').toLowerCase().includes(term)
    );
  });

  const getActionBadge = (action) => {
    if (!action) return <span className="badge badge-medium">LOG</span>;
    if (action.includes('UPLOAD')) return <span className="badge badge-low">UPLOAD</span>;
    if (action.includes('APPROVED')) return <span className="badge badge-low">APPROVED</span>;
    if (action.includes('REJECTED')) return <span className="badge badge-critical">REJECTED</span>;
    return <span className="badge badge-medium">{action}</span>;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <History color="#3b82f6" /> System Audit Trail
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Security logs, document uploads, user decisions, and system events for compliance auditing
          </p>
        </div>

        <button onClick={fetchLogs} className="btn btn-secondary" disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          Refresh Logs
        </button>
      </div>

      <div className="card" style={{ padding: '1rem 1.5rem' }}>
        <div style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="form-control"
            placeholder="Search by action, user email, or invoice number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>
      </div>

      {error && (
        <div style={{ padding: '0.75rem 1rem', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', borderRadius: 'var(--radius-md)' }}>
          {error}
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Action</th>
                <th>User / Operator</th>
                <th>Invoice Ref</th>
                <th>Fraud Score</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>
                    Loading audit trail records...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No audit records found matching your filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Clock size={14} color="var(--text-muted)" />
                        {new Date(log.timestamp).toLocaleString()}
                      </div>
                    </td>
                    <td>{getActionBadge(log.action)}</td>
                    <td style={{ fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <User size={14} color="#3b82f6" />
                        {log.user_email || 'System'}
                      </div>
                    </td>
                    <td>
                      {log.invoice_number ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontFamily: 'var(--font-mono)' }}>
                          <FileText size={14} color="var(--text-muted)" />
                          {log.invoice_number}
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td>
                      {log.risk_score !== undefined && log.risk_score !== null ? (
                        <span style={{ fontWeight: 700, color: log.risk_score > 50 ? '#ef4444' : '#10b981' }}>
                          {log.risk_score} / 100
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {log.comments || log.reason || '-'}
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
