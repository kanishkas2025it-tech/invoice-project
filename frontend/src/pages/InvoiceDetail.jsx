import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { invoiceAPI } from '../services/api';
import {
  FileText,
  ShieldCheck,
  AlertTriangle,
  AlertOctagon,
  Check,
  X,
  Clock,
  Building,
  CreditCard,
  Layers,
  FileCheck,
  RefreshCw,
  ArrowLeft
} from 'lucide-react';

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('FACTORS'); // FACTORS, ExtractedData, RawOCR

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  const fetchInvoice = async () => {
    setLoading(true);
    try {
      const res = await invoiceAPI.getById(id);
      setInvoice(res.data);
      setComments(res.data.decision_comments || '');
    } catch (err) {
      console.error('Error loading invoice detail:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus) => {
    setActionLoading(true);
    try {
      await invoiceAPI.updateStatus(id, newStatus, comments);
      await fetchInvoice();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReanalyze = async () => {
    setActionLoading(true);
    try {
      await invoiceAPI.reanalyze(id);
      await fetchInvoice();
    } catch (err) {
      alert('Re-analysis failed');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading || !invoice) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <RefreshCw size={32} style={{ animation: 'spin 1s linear infinite', color: 'var(--accent-primary)' }} />
      </div>
    );
  }

  const { fraud_analysis, extracted_data } = invoice;
  const isCritical = fraud_analysis.risk_level === 'CRITICAL';
  const isHigh = fraud_analysis.risk_level === 'HIGH';
  const isMedium = fraud_analysis.risk_level === 'MEDIUM';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button onClick={() => navigate('/invoices')} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem' }}>
            <ArrowLeft size={16} /> Back
          </button>
          <div>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 800 }}>
              Invoice Analysis: {invoice.invoice_number}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Vendor: <strong>{invoice.vendor_name}</strong> | Uploaded: {new Date(invoice.upload_date).toLocaleString()}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button onClick={handleReanalyze} disabled={actionLoading} className="btn btn-secondary">
            <RefreshCw size={16} /> Re-Run AI Analysis
          </button>
          <span className={`badge badge-${invoice.status.toLowerCase()}`} style={{ fontSize: '0.9rem', padding: '0.4rem 1rem' }}>
            STATUS: {invoice.status}
          </span>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid-2" style={{ gridTemplateColumns: '40% 60%', gap: '1.5rem' }}>
        {/* Left Side: Document Preview & Header Summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="card" style={{ padding: '1rem', minHeight: '520px', display: 'flex', flexDirection: 'column' }}>
            <div className="card-header">
              <h3 className="card-title"><FileText size={20} color="#3b82f6" /> Document Preview</h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{invoice.file_name}</span>
            </div>

            {/* Document Viewer Frame */}
            <div style={{ flex: 1, background: '#080a10', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }}>
              {invoice.file_type === 'pdf' ? (
                <iframe
                  src={`/api/invoices/${invoice.id}/file`}
                  title="Invoice PDF"
                  style={{ width: '100%', height: '500px', border: 'none' }}
                />
              ) : (
                <img
                  src={`/api/invoices/${invoice.id}/file`}
                  alt="Invoice Document"
                  style={{ maxW: '100%', maxHeight: '480px', objectFit: 'contain' }}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'block';
                  }}
                />
              )}
              <div style={{ display: 'none', textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                Document Preview Unavailable
              </div>
            </div>
          </div>

          {/* Extracted Header Details Card */}
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '1rem' }}><Building size={20} color="#3b82f6" /> Financial Header Summary</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Vendor ID</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{extracted_data?.vendor?.vendor_id}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>PO Number</span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>{extracted_data?.po_number || 'N/A'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
                <span>${extracted_data?.subtotal?.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Tax</span>
                <span>${extracted_data?.tax?.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.25rem', fontWeight: 800, fontSize: '1.1rem' }}>
                <span>Invoice Total</span>
                <span style={{ color: 'var(--accent-primary)' }}>${extracted_data?.total_amount?.toLocaleString()} {extracted_data?.currency}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: AI Explainable Fraud Engine Analysis & Review Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Executive Risk Score Dial & Tier Card */}
          <div className="card" style={{
            background: isCritical ? 'rgba(239,68,68,0.12)' : (isHigh ? 'rgba(249,115,22,0.12)' : (isMedium ? 'rgba(245,158,11,0.12)' : 'rgba(16,185,129,0.12)')),
            border: `1px solid ${isCritical ? 'rgba(239,68,68,0.35)' : 'rgba(16,185,129,0.35)'}`
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <span className={`badge badge-${fraud_analysis.risk_level.toLowerCase()}`} style={{ fontSize: '0.85rem' }}>
                  {fraud_analysis.risk_level} FRAUD RISK TIER
                </span>
                <div className="score-gauge-container" style={{ alignItems: 'flex-start', margin: '0.75rem 0' }}>
                  <div className="score-gauge-value" style={{ color: isCritical ? '#ef4444' : (isHigh ? '#f97316' : (isMedium ? '#f59e0b' : '#10b981')) }}>
                    {fraud_analysis.risk_score}<span style={{ fontSize: '1.5rem', color: 'var(--text-muted)' }}>/100</span>
                  </div>
                </div>
                <p style={{ fontSize: '0.925rem', color: 'var(--text-primary)', maxW: '500px' }}>
                  {fraud_analysis.explanation_summary}
                </p>
              </div>

              {/* Sub-Score Breakdown Meters */}
              <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1rem 1.25rem', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: '0.5rem', minWidth: '220px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Duplicate Score</span>
                  <span style={{ fontWeight: 700, color: fraud_analysis.duplicate_score > 50 ? '#ef4444' : '#10b981' }}>{fraud_analysis.duplicate_score}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>ML Anomaly Score</span>
                  <span style={{ fontWeight: 700, color: fraud_analysis.anomaly_score > 50 ? '#f97316' : '#10b981' }}>{fraud_analysis.anomaly_score}%</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Vendor Risk Score</span>
                  <span style={{ fontWeight: 700, color: fraud_analysis.vendor_risk_score > 50 ? '#f59e0b' : '#10b981' }}>{fraud_analysis.vendor_risk_score}/100</span>
                </div>
              </div>
            </div>

            {/* Recommended Action Alert Box */}
            <div style={{ marginTop: '1.25rem', padding: '0.85rem 1.25rem', background: 'rgba(15,20,32,0.8)', borderLeft: `4px solid ${isCritical ? '#ef4444' : '#3b82f6'}`, borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em' }}>
                Recommended Action for Finance Team
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 600, marginTop: '0.2rem', color: isCritical ? '#ef4444' : 'var(--text-primary)' }}>
                {fraud_analysis.recommended_action}
              </div>
            </div>
          </div>

          {/* Explainable Risk Factors Breakdown */}
          <div className="card">
            <div className="card-header" style={{ marginBottom: '1rem' }}>
              <h3 className="card-title"><AlertOctagon size={20} color="#f59e0b" /> Why Was This Invoice Flagged? (Risk Factors)</h3>
            </div>

            {fraud_analysis.risk_factors?.length === 0 ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', color: '#10b981', fontWeight: 600, background: 'rgba(16,185,129,0.1)', borderRadius: 'var(--radius-md)' }}>
                <Check size={24} style={{ margin: '0 auto 0.5rem auto' }} />
                No suspicious risk factors detected! Complete clean pass.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {fraud_analysis.risk_factors.map((factor, idx) => (
                  <div key={idx} style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                        <span className={`badge badge-${factor.severity?.toLowerCase()}`}>
                          {factor.severity}
                        </span>
                        <strong style={{ fontSize: '0.95rem', color: 'var(--text-primary)' }}>{factor.title}</strong>
                      </div>
                      <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                        {factor.description}
                      </p>
                    </div>
                    <div style={{ background: 'rgba(239,68,68,0.15)', color: '#ef4444', fontWeight: 800, padding: '0.3rem 0.65rem', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                      +{factor.score_impact} Risk Impact
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment & Bank Details Verification Card */}
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '1rem' }}><CreditCard size={20} color="#10b981" /> Verified Payment & Bank Details</h3>
            <div className="grid-2">
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Bank Name</span>
                <div style={{ fontWeight: 600 }}>{extracted_data?.payment_details?.bank_name || 'N/A'}</div>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Masked Account Number</span>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#f59e0b' }}>
                  {extracted_data?.payment_details?.masked_account_number || 'XXXXXX6655'}
                </div>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>IFSC / SWIFT Code</span>
                <div style={{ fontFamily: 'var(--font-mono)' }}>{extracted_data?.payment_details?.ifsc_swift || 'N/A'}</div>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Payment Terms</span>
                <div style={{ fontWeight: 600 }}>{extracted_data?.payment_details?.payment_terms || 'Net 30'}</div>
              </div>
            </div>
          </div>

          {/* Decision Action Form for Finance Team */}
          <div className="card" style={{ border: '1px solid var(--border-hover)' }}>
            <h3 className="card-title" style={{ marginBottom: '0.75rem' }}><FileCheck size={20} color="#3b82f6" /> Finance Team Audit Decision</h3>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: '0.4rem' }}>
                Review Notes & Decision Comments
              </label>
              <textarea
                className="form-control"
                rows="2"
                placeholder="Enter verification comments (e.g., Verified bank account via phone call with vendor CFO...)"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <button
                onClick={() => handleStatusUpdate('APPROVED')}
                disabled={actionLoading}
                className="btn btn-success"
                style={{ flex: 1 }}
              >
                <Check size={18} /> Approve Invoice
              </button>
              <button
                onClick={() => handleStatusUpdate('UNDER_REVIEW')}
                disabled={actionLoading}
                className="btn btn-secondary"
                style={{ flex: 1 }}
              >
                <Clock size={18} /> Mark Under Investigation
              </button>
              <button
                onClick={() => handleStatusUpdate('REJECTED')}
                disabled={actionLoading}
                className="btn btn-danger"
                style={{ flex: 1 }}
              >
                <X size={18} /> Reject & Block Payment
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
