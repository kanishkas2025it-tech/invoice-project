import React from 'react';
import { reportAPI } from '../services/api';
import { Download, FileSpreadsheet, ShieldAlert, Users, Copy, Calendar } from 'lucide-react';

export default function Reports() {
  const handleDownload = (url) => {
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', '');
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 800 }}>
          Executive Reporting & CSV Export Center
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.925rem' }}>
          Generate & download detailed compliance audit reports, vendor risk metrics, and fraud incident logs
        </p>
      </div>

      <div className="grid-2">
        {/* Report Card 1 */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.5rem' }}>
          <div>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'rgba(239,68,68,0.15)', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
              <ShieldAlert size={26} />
            </div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 700 }}>
              Fraud Detection Master Incident Report
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Comprehensive CSV extract of all invoices analyzed, fraud scores, ML anomaly flags, risk factors, and decision statuses.
            </p>
          </div>
          <button onClick={() => handleDownload(reportAPI.exportFraudCSV())} className="btn btn-primary">
            <Download size={18} /> Export Fraud CSV Report
          </button>
        </div>

        {/* Report Card 2 */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.5rem' }}>
          <div>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'rgba(59,130,246,0.15)', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
              <Users size={26} />
            </div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 700 }}>
              Vendor Risk Directory & Bank Change Audit
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Full summary of registered vendors, total volume billed, historical rejections, bank detail change flags, and risk scores.
            </p>
          </div>
          <button onClick={() => handleDownload(reportAPI.exportVendorCSV())} className="btn btn-primary">
            <Download size={18} /> Export Vendor Risk CSV
          </button>
        </div>

        {/* Report Card 3 */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.5rem' }}>
          <div>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'rgba(245,158,11,0.15)', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
              <Copy size={26} />
            </div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 700 }}>
              Duplicate Invoices & Near-Duplicate Summary
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Filtered audit of exact duplicate submissions and near-duplicate text similarity matches above 50% threshold.
            </p>
          </div>
          <button onClick={() => handleDownload(reportAPI.exportFraudCSV())} className="btn btn-secondary">
            <FileSpreadsheet size={18} /> Download Duplicates CSV
          </button>
        </div>

        {/* Report Card 4 */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.5rem' }}>
          <div>
            <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'rgba(16,185,129,0.15)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
              <Calendar size={26} />
            </div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 700 }}>
              Monthly Enterprise Invoice Analytics
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Monthly aggregated invoice volume totals, subtotal vs tax distributions, and finance team approval rates.
            </p>
          </div>
          <button onClick={() => handleDownload(reportAPI.exportFraudCSV())} className="btn btn-secondary">
            <FileSpreadsheet size={18} /> Download Monthly Summary
          </button>
        </div>
      </div>
    </div>
  );
}
