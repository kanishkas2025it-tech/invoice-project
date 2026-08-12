import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { dashboardAPI } from '../services/api';
import {
  FileText,
  DollarSign,
  ShieldCheck,
  AlertTriangle,
  AlertOctagon,
  Copy,
  Clock,
  TrendingUp,
  ArrowRight
} from 'lucide-react';
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend
} from 'recharts';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await dashboardAPI.getStats();
      setData(res.data);
    } catch (err) {
      console.error('Failed to load dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          <div className="logo-icon" style={{ animation: 'spin 1s linear infinite', margin: '0 auto 1rem auto' }}>
            ⚡
          </div>
          <p>Analyzing MongoDB Fraud Analytics Engine Data...</p>
        </div>
      </div>
    );
  }

  const { summary, charts, recent_alerts } = data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 800 }}>
          Executive Fraud Monitoring Dashboard
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.925rem' }}>
          Real-time AI/ML statistical anomaly scoring & automated risk classification
        </p>
      </div>

      {/* 9 Summary Metric Cards Grid */}
      <div className="grid-3">
        <div className="card stat-card">
          <div>
            <div className="stat-label">Total Invoices</div>
            <div className="stat-value">{summary.total_invoices}</div>
            <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 600 }}>Active in DB</span>
          </div>
          <div className="stat-icon-wrapper" style={{ color: '#3b82f6' }}>
            <FileText size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-label">Total Billed Volume</div>
            <div className="stat-value">${summary.total_amount.toLocaleString()}</div>
            <span style={{ fontSize: '0.75rem', color: '#3b82f6', fontWeight: 600 }}>Enterprise Accounts</span>
          </div>
          <div className="stat-icon-wrapper" style={{ color: '#10b981' }}>
            <DollarSign size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-label">Pending Reviews</div>
            <div className="stat-value">{summary.pending_reviews}</div>
            <span style={{ fontSize: '0.75rem', color: '#f59e0b', fontWeight: 600 }}>Action Required</span>
          </div>
          <div className="stat-icon-wrapper" style={{ color: '#f59e0b' }}>
            <Clock size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-label">Low Risk (0–24)</div>
            <div className="stat-value" style={{ color: '#10b981' }}>{summary.low_risk}</div>
            <span className="badge badge-low">CLEAN</span>
          </div>
          <div className="stat-icon-wrapper" style={{ color: '#10b981', background: 'rgba(16,185,129,0.1)' }}>
            <ShieldCheck size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-label">Medium Risk (25–49)</div>
            <div className="stat-value" style={{ color: '#f59e0b' }}>{summary.medium_risk}</div>
            <span className="badge badge-medium">WARNING</span>
          </div>
          <div className="stat-icon-wrapper" style={{ color: '#f59e0b', background: 'rgba(245,158,11,0.1)' }}>
            <AlertTriangle size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-label">High / Critical Risk</div>
            <div className="stat-value" style={{ color: '#ef4444' }}>{summary.high_risk + summary.critical_risk}</div>
            <span className="badge badge-critical">FLAGGED</span>
          </div>
          <div className="stat-icon-wrapper" style={{ color: '#ef4444', background: 'rgba(239,68,68,0.1)' }}>
            <AlertOctagon size={24} />
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid-2">
        {/* Chart 1: Invoice Volume & Amount over time */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><TrendingUp size={20} color="#3b82f6" /> Invoice Volume & Amount Over Time</h3>
          </div>
          <div style={{ height: '280px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.volume_over_time}>
                <defs>
                  <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
                <YAxis stroke="#9ca3af" fontSize={12} />
                <Tooltip contentStyle={{ background: '#121824', borderColor: 'var(--border-color)', borderRadius: '8px', color: '#fff' }} />
                <Area type="monotone" dataKey="amount" stroke="#3b82f6" fillOpacity={1} fill="url(#colorAmt)" name="Total Billed ($)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Fraud Risk Distribution */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><ShieldCheck size={20} color="#10b981" /> Fraud Risk Score Tier Distribution</h3>
          </div>
          <div style={{ height: '280px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.risk_distribution} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="value">
                  {charts.risk_distribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#121824', borderColor: 'var(--border-color)', borderRadius: '8px', color: '#fff' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: High Risk Invoices by Vendor */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><AlertTriangle size={20} color="#f59e0b" /> Top Vendors by High Risk Flag Count</h3>
          </div>
          <div style={{ height: '260px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.high_risk_by_vendor}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="vendor" stroke="#9ca3af" fontSize={11} interval={0} />
                <YAxis stroke="#9ca3af" fontSize={12} />
                <Tooltip contentStyle={{ background: '#121824', borderColor: 'var(--border-color)', borderRadius: '8px', color: '#fff' }} />
                <Bar dataKey="high_risk_count" fill="#ef4444" radius={[6, 6, 0, 0]} name="High Risk Invoices" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Isolation Forest Amount Anomalies */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><AlertOctagon size={20} color="#ef4444" /> ML Isolation Forest Amount Scatter Plot</h3>
          </div>
          <div style={{ height: '260px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="amount" name="Invoice Amount" stroke="#9ca3af" fontSize={12} unit="$" />
                <YAxis dataKey="risk_score" name="Fraud Risk Score" stroke="#9ca3af" fontSize={12} domain={[0, 100]} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ background: '#121824', borderColor: 'var(--border-color)', borderRadius: '8px', color: '#fff' }} />
                <Scatter name="Invoices" data={charts.amount_anomalies} fill="#3b82f6">
                  {charts.amount_anomalies.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.is_anomaly ? '#ef4444' : '#10b981'} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Fraud Security Alerts Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title"><AlertTriangle size={20} color="#f59e0b" /> Recent Fraud Alerts & Risk Triggers</h3>
          <Link to="/alerts" className="btn btn-secondary" style={{ fontSize: '0.85rem' }}>
            View All Alerts <ArrowRight size={16} />
          </Link>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Vendor</th>
                <th>Amount</th>
                <th>Risk Score</th>
                <th>Severity Tier</th>
                <th>Primary Detection Rationale</th>
                <th>Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {recent_alerts.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No recent alerts found</td>
                </tr>
              ) : (
                recent_alerts.map((alt) => (
                  <tr key={alt.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--accent-primary)' }}>
                      {alt.invoice_number}
                    </td>
                    <td>{alt.vendor_name}</td>
                    <td style={{ fontWeight: 700 }}>${alt.total_amount?.toLocaleString()}</td>
                    <td>
                      <span style={{ fontWeight: 800, fontSize: '1rem', color: alt.risk_score >= 75 ? '#ef4444' : (alt.risk_score >= 50 ? '#f97316' : '#f59e0b') }}>
                        {alt.risk_score}/100
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${alt.severity?.toLowerCase()}`}>
                        {alt.severity}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxW: '300px' }}>
                      {alt.reason}
                    </td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {new Date(alt.created_at).toLocaleDateString()}
                    </td>
                    <td>
                      <span className={`badge badge-${alt.status === 'NEW' ? 'pending' : (alt.status === 'RESOLVED' ? 'approved' : 'review')}`}>
                        {alt.status}
                      </span>
                    </td>
                    <td>
                      <button
                        onClick={() => navigate(`/invoices/${alt.invoice_id}`)}
                        className="btn btn-secondary"
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                      >
                        Inspect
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
