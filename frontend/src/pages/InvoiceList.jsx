import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { invoiceAPI } from '../services/api';
import { Search, Filter, Eye, RefreshCw, AlertTriangle } from 'lucide-react';

export default function InvoiceList() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [riskLevel, setRiskLevel] = useState('');
  const [status, setStatus] = useState('');
  const [totalCount, setTotalCount] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    fetchInvoices();
  }, [riskLevel, status]);

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const res = await invoiceAPI.list({
        search: search || undefined,
        risk_level: riskLevel || undefined,
        status: status || undefined,
        limit: 100
      });
      setInvoices(res.data.invoices);
      setTotalCount(res.data.total);
    } catch (err) {
      console.error('Failed to fetch invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchInvoices();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 800 }}>
            Enterprise Invoice Management
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.925rem' }}>
            Comprehensive directory of extracted & fraud-analyzed invoices ({totalCount} Records)
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: '1rem 1.25rem' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: '2.5rem' }}
              placeholder="Search by invoice #, vendor, PO..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ minWidth: '160px' }}>
            <select className="form-control" value={riskLevel} onChange={(e) => setRiskLevel(e.target.value)}>
              <option value="">All Risk Tiers</option>
              <option value="LOW">Low Risk (0-24)</option>
              <option value="MEDIUM">Medium Risk (25-49)</option>
              <option value="HIGH">High Risk (50-74)</option>
              <option value="CRITICAL">Critical Risk (75-100)</option>
            </select>
          </div>

          <div style={{ minWidth: '160px' }}>
            <select className="form-control" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary">
            <Search size={16} /> Search
          </button>

          <button
            type="button"
            onClick={() => { setSearch(''); setRiskLevel(''); setStatus(''); fetchInvoices(); }}
            className="btn btn-secondary"
          >
            Reset
          </button>
        </form>
      </div>

      {/* Invoice Data Table */}
      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Vendor</th>
                <th>Invoice Date</th>
                <th>Total Amount</th>
                <th>Fraud Score</th>
                <th>Risk Level</th>
                <th>Status</th>
                <th>Uploaded</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '2rem' }}>
                    <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite' }} />
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                    No invoices matching query filters found in MongoDB.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--accent-primary)' }}>
                      {inv.invoice_number}
                    </td>
                    <td style={{ fontWeight: 500 }}>{inv.vendor_name}</td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{inv.invoice_date}</td>
                    <td style={{ fontWeight: 700 }}>${inv.total_amount?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td>
                      <span style={{ fontWeight: 800, fontSize: '1rem', color: inv.risk_score >= 75 ? '#ef4444' : (inv.risk_score >= 50 ? '#f97316' : (inv.risk_score >= 25 ? '#f59e0b' : '#10b981')) }}>
                        {inv.risk_score}/100
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${inv.risk_level?.toLowerCase()}`}>
                        {inv.risk_level}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${inv.status === 'APPROVED' ? 'approved' : (inv.status === 'REJECTED' ? 'rejected' : (inv.status === 'UNDER_REVIEW' ? 'review' : 'pending'))}`}>
                        {inv.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(inv.upload_date).toLocaleDateString()}
                    </td>
                    <td>
                      <button
                        onClick={() => navigate(`/invoices/${inv.id}`)}
                        className="btn btn-secondary"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                      >
                        <Eye size={14} /> Review
                      </button>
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
