import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { invoiceAPI } from '../services/api';
import {
  UploadCloud,
  FileText,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Eye,
  Edit3
} from 'lucide-react';

export default function InvoiceUpload() {
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [processingStage, setProcessingStage] = useState('IDLE'); // IDLE, UPLOADING, OCR_EXTRACTING, FRAUD_ANALYZING, COMPLETE, ERROR
  const [resultData, setResultData] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [editedData, setEditedData] = useState(null);
  const navigate = useNavigate();

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setErrorMessage('');
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
      setErrorMessage('');
    }
  };

  const startUploadAndProcessing = async () => {
    if (!file) {
      setErrorMessage('Please select an invoice PDF or image file first');
      return;
    }

    setProcessingStage('UPLOADING');
    setErrorMessage('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      // Simulate step progress for user clarity
      setTimeout(() => setProcessingStage('OCR_EXTRACTING'), 800);
      setTimeout(() => setProcessingStage('FRAUD_ANALYZING'), 1800);

      const res = await invoiceAPI.upload(formData);
      setResultData(res.data);
      setEditedData(res.data.extracted_data);
      setProcessingStage('COMPLETE');
    } catch (err) {
      console.error('Upload Error:', err);
      setErrorMessage(err.response?.data?.detail || 'Failed to process and analyze invoice');
      setProcessingStage('ERROR');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxW: '1000px', margin: '0 auto' }}>
      <div>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 800 }}>
          Upload & Analyze New Invoice
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.925rem' }}>
          Real-time EasyOCR / PyMuPDF parsing, mathematical consistency check, and ML Isolation Forest fraud evaluation
        </p>
      </div>

      {processingStage !== 'COMPLETE' && (
        <div className="card" style={{ padding: '2.5rem', textAlign: 'center' }}>
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            style={{
              border: `2px dashed ${dragOver ? 'var(--accent-primary)' : 'var(--border-color)'}`,
              borderRadius: 'var(--radius-lg)',
              padding: '3rem 2rem',
              background: dragOver ? 'rgba(59,130,246,0.05)' : 'rgba(15,20,32,0.4)',
              cursor: 'pointer',
              transition: 'var(--transition-fast)'
            }}
            onClick={() => document.getElementById('fileInput').click()}
          >
            <input
              id="fileInput"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              style={{ display: 'none' }}
              onChange={handleFileSelect}
            />

            <div style={{ width: '64px', height: '64px', background: 'rgba(59,130,246,0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto', color: 'var(--accent-primary)' }}>
              <UploadCloud size={32} />
            </div>

            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', marginBottom: '0.5rem' }}>
              {file ? file.name : 'Drag & drop invoice document here'}
            </h3>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Supported formats: <strong>PDF, PNG, JPG, JPEG</strong> (Max size: 15MB)
            </p>

            {file && (
              <div style={{ marginTop: '1rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 1rem', background: 'rgba(16,185,129,0.15)', color: '#10b981', borderRadius: 'var(--radius-full)', fontWeight: 600, fontSize: '0.85rem' }}>
                <FileText size={16} /> Selected: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
              </div>
            )}
          </div>

          {errorMessage && (
            <div style={{ marginTop: '1.5rem', padding: '0.75rem 1rem', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', borderRadius: 'var(--radius-md)', fontSize: '0.9rem' }}>
              {errorMessage}
            </div>
          )}

          {processingStage !== 'IDLE' && processingStage !== 'ERROR' && (
            <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                <div style={{ color: processingStage === 'UPLOADING' ? 'var(--accent-primary)' : '#10b981', fontWeight: 600, fontSize: '0.85rem' }}>
                  1. Document Upload
                </div>
                <ArrowRight size={14} color="var(--text-muted)" />
                <div style={{ color: processingStage === 'OCR_EXTRACTING' ? 'var(--accent-primary)' : (processingStage === 'FRAUD_ANALYZING' ? '#10b981' : 'var(--text-muted)'), fontWeight: 600, fontSize: '0.85rem' }}>
                  2. OCR Data Extraction
                </div>
                <ArrowRight size={14} color="var(--text-muted)" />
                <div style={{ color: processingStage === 'FRAUD_ANALYZING' ? 'var(--accent-primary)' : 'var(--text-muted)', fontWeight: 600, fontSize: '0.85rem' }}>
                  3. AI Fraud Risk Evaluation
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                <RefreshCw size={20} style={{ animation: 'spin 1s linear infinite' }} />
                <span>Processing... {processingStage.replace('_', ' ')}</span>
              </div>
            </div>
          )}

          {processingStage === 'IDLE' && file && (
            <div style={{ marginTop: '2rem' }}>
              <button onClick={startUploadAndProcessing} className="btn btn-primary" style={{ padding: '0.8rem 2.5rem', fontSize: '1rem' }}>
                Start OCR & Fraud Analysis <ArrowRight size={18} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* COMPLETE Processing Results View */}
      {processingStage === 'COMPLETE' && resultData && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Risk Score Banner */}
          <div className="card" style={{
            background: resultData.fraud_analysis.risk_level === 'CRITICAL' ? 'rgba(239,68,68,0.15)' :
                        (resultData.fraud_analysis.risk_level === 'HIGH' ? 'rgba(249,115,22,0.15)' :
                        (resultData.fraud_analysis.risk_level === 'MEDIUM' ? 'rgba(245,158,11,0.15)' : 'rgba(16,185,129,0.15)')),
            border: `1px solid ${resultData.fraud_analysis.risk_level === 'CRITICAL' ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)'}`
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span className={`badge badge-${resultData.fraud_analysis.risk_level.toLowerCase()}`}>
                    {resultData.fraud_analysis.risk_level} RISK TIER
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    Invoice #{resultData.invoice_number}
                  </span>
                </div>

                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', fontWeight: 800, marginTop: '0.5rem' }}>
                  Fraud Risk Score: {resultData.fraud_analysis.risk_score} / 100
                </h2>

                <p style={{ color: 'var(--text-primary)', marginTop: '0.25rem', fontSize: '0.95rem' }}>
                  <strong>Recommendation:</strong> {resultData.fraud_analysis.recommended_action}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button onClick={() => navigate(`/invoices/${resultData.id}`)} className="btn btn-primary">
                  <Eye size={18} /> Inspect Full Analysis
                </button>
                <button onClick={() => { setProcessingStage('IDLE'); setFile(null); setResultData(null); }} className="btn btn-secondary">
                  Upload Another
                </button>
              </div>
            </div>
          </div>

          {/* Extracted Data Review & Verification Form */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><Edit3 size={20} color="#3b82f6" /> OCR Extracted Data Review</h3>
              <span style={{ fontSize: '0.85rem', color: '#10b981', fontWeight: 600 }}>Stored in MongoDB</span>
            </div>

            <div className="grid-2">
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Invoice Number</label>
                <input className="form-control" value={editedData?.invoice_number || ''} onChange={(e) => setEditedData({...editedData, invoice_number: e.target.value})} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Vendor Name</label>
                <input className="form-control" value={editedData?.vendor?.vendor_name || ''} onChange={(e) => setEditedData({...editedData, vendor: {...editedData.vendor, vendor_name: e.target.value}})} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Invoice Date</label>
                <input className="form-control" value={editedData?.invoice_date || ''} onChange={(e) => setEditedData({...editedData, invoice_date: e.target.value})} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Total Amount ($)</label>
                <input className="form-control" type="number" value={editedData?.total_amount || 0} onChange={(e) => setEditedData({...editedData, total_amount: parseFloat(e.target.value)})} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Subtotal ($)</label>
                <input className="form-control" type="number" value={editedData?.subtotal || 0} onChange={(e) => setEditedData({...editedData, subtotal: parseFloat(e.target.value)})} />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Tax ($)</label>
                <input className="form-control" type="number" value={editedData?.tax || 0} onChange={(e) => setEditedData({...editedData, tax: parseFloat(e.target.value)})} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
