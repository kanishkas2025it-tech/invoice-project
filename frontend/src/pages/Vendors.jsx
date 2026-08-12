import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { vendorAPI } from '../services/api';
import { Users, Search, Eye, ShieldAlert, CreditCard, RefreshCw } from 'lucide-react';

export default function Vendors() {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    setLoading(true);
    try {
      const res = await vendorAPI.list(search || undefined);
      setVendors(res.data);
    } catch (err) {
      console.error('Error fetching vendors:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchVendors();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 800 }}>
            Vendor Risk Management Directory
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.925rem' }}>
            Master directory of vendor profiles, risk scores, historical rejections & bank account tracking
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="card" style={{ padding: '1rem 1.25rem' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '1rem' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: '2.5rem' }}
              placeholder="Search vendor name or vendor ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Search
          </button>
        </form>
      </div>

      {/* Vendors Table */}
      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Vendor ID</th>
                <th>Vendor Name</th>
                <th>Invoices</th>
                <th>Total Billed</th>
                <th>Avg Amount</th>
                <th>Risk Score</th>
                <th>Rejected</th>
                <th>Alerts</th>
                <th>Bank Account</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: 'center', padding: '2rem' }}>
                    <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite' }} />
                  </td>
                </tr>
              ) : vendors.length === 0 ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                    No vendor profiles found.
                  </td>
                </tr>
              ) : (
                vendors.map((v) => {
                  const maskedAcc = v.bank_account_number ? ('X'.repeat(Math.max(v.bank_account_number.length - 4, 4)) + v.bank_account_number.slice(-4)) : 'N/A';
                  return (
                    <tr key={v.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--accent-primary)' }}>
                        {v.vendor_id}
                      </td>
                      <td style={{ fontWeight: 600 }}>{v.vendor_name}</td>
                      <td>{v.invoice_count || 0}</td>
                      <td style={{ fontWeight: 700 }}>${(v.total_billed || 0).toLocaleString()}</td>
                      <td>${(v.average_amount || 0).toLocaleString()}</td>
                      <td>
                        <span style={{ fontWeight: 800, color: v.risk_score >= 70 ? '#ef4444' : (v.risk_score >= 40 ? '#f59e0b' : '#10b981') }}>
                          {v.risk_score}/100
                        </span>
                      </td>
                      <td style={{ color: v.rejected_invoices_count > 0 ? '#ef4444' : 'inherit', fontWeight: v.rejected_invoices_count > 0 ? 700 : 400 }}>
                        {v.rejected_invoices_count || 0}
                      </td>
                      <td>
                        <span className={`badge badge-${v.fraud_alerts_count > 2 ? 'critical' : (v.fraud_alerts_count > 0 ? 'medium' : 'low')}`}>
                          {v.fraud_alerts_count || 0} Alerts
                        </span>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: v.bank_account_changed ? '#f59e0b' : 'var(--text-secondary)' }}>
                        {maskedAcc} {v.bank_account_changed && '⚠️'}
                      </td>
                      <td>
                        <button
                          onClick={() => navigate(`/vendors/${v.vendor_id}`)}
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                        >
                          <Eye size={14} /> Profile
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
