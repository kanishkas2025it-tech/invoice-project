import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { vendorAPI } from '../services/api';
import { Building, ArrowLeft, ShieldAlert, FileText, CreditCard, RefreshCw, Eye } from 'lucide-react';

export default function VendorDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVendorDetail();
  }, [id]);

  const fetchVendorDetail = async () => {
    setLoading(true);
    try {
      const res = await vendorAPI.getById(id);
      setVendor(res.data);
    } catch (err) {
      console.error('Error fetching vendor detail:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !vendor) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <RefreshCw size={32} style={{ animation: 'spin 1s linear infinite', color: 'var(--accent-primary)' }} />
      </div>
    );
  }

  const maskedAccount = vendor.bank_account_number ? ('X'.repeat(Math.max(vendor.bank_account_number.length - 4, 4)) + vendor.bank_account_number.slice(-4)) : 'N/A';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button onClick={() => navigate('/vendors')} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem' }}>
          <ArrowLeft size={16} /> Back to Vendors
        </button>
        <div>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 800 }}>
            Vendor Profile: {vendor.vendor_name}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            ID: <strong style={{ fontFamily: 'var(--font-mono)' }}>{vendor.vendor_id}</strong>
          </p>
        </div>
      </div>

      {/* Summary Cards Row */}
      <div className="grid-4">
        <div className="card stat-card">
          <div>
            <div className="stat-label">Vendor Risk Score</div>
            <div className="stat-value" style={{ color: vendor.risk_score >= 70 ? '#ef4444' : '#10b981' }}>
              {vendor.risk_score}/100
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ color: '#f59e0b' }}><ShieldAlert size={24} /></div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-label">Total Invoices Billed</div>
            <div className="stat-value">{vendor.invoices?.length || 0}</div>
          </div>
          <div className="stat-icon-wrapper" style={{ color: '#3b82f6' }}><FileText size={24} /></div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-label">Total Volume ($)</div>
            <div className="stat-value">${(vendor.total_billed || 0).toLocaleString()}</div>
          </div>
          <div className="stat-icon-wrapper" style={{ color: '#10b981' }}><CreditCard size={24} /></div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-label">Average Invoice ($)</div>
            <div className="stat-value">${(vendor.average_amount || 0).toLocaleString()}</div>
          </div>
          <div className="stat-icon-wrapper" style={{ color: '#6366f1' }}><Building size={24} /></div>
        </div>
      </div>

      {/* Bank Account Verification Notice */}
      <div className="card" style={{ borderLeft: `4px solid ${vendor.bank_account_changed ? '#f59e0b' : '#10b981'}` }}>
        <h3 className="card-title"><CreditCard size={20} color="#3b82f6" /> Master Bank Account Information</h3>
        <div style={{ display: 'flex', gap: '2rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Registered Bank</span>
            <div style={{ fontWeight: 600 }}>{vendor.bank_name || 'Standard Financial Bank'}</div>
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Masked Account Number</span>
            <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#f59e0b' }}>{maskedAccount}</div>
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>IFSC / SWIFT</span>
            <div style={{ fontFamily: 'var(--font-mono)' }}>{vendor.ifsc_swift || 'CHASUS33XXX'}</div>
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Account Change Status</span>
            <div>
              <span className={`badge badge-${vendor.bank_account_changed ? 'medium' : 'low'}`}>
                {vendor.bank_account_changed ? 'RECENT BANK CHANGE FLAGGED' : 'VERIFIED STABLE'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Vendor Invoices History */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title"><FileText size={20} color="#3b82f6" /> Vendor Invoice Transaction History</h3>
        </div>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Date</th>
                <th>Total Amount</th>
                <th>Risk Score</th>
                <th>Risk Level</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {!vendor.invoices || vendor.invoices.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1.5rem' }}>No invoice history found</td>
                </tr>
              ) : (
                vendor.invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', fontWeight: 600 }}>{inv.invoice_number}</td>
                    <td>{inv.invoice_date}</td>
                    <td style={{ fontWeight: 700 }}>${inv.total_amount?.toLocaleString()}</td>
                    <td style={{ fontWeight: 800, color: inv.risk_score >= 75 ? '#ef4444' : '#10b981' }}>{inv.risk_score}/100</td>
                    <td><span className={`badge badge-${inv.risk_level?.toLowerCase()}`}>{inv.risk_level}</span></td>
                    <td><span className={`badge badge-${inv.status?.toLowerCase()}`}>{inv.status}</span></td>
                    <td>
                      <button onClick={() => navigate(`/invoices/${inv.id}`)} className="btn btn-secondary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}>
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
