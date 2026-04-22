import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { getKedeputianList, getStatsSummary } from '../lib/api';

export default function Dashboard() {
  const [kedeputian, setKedeputian] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([getKedeputianList(), getStatsSummary()])
      .then(([kepRes, sumRes]) => {
        setKedeputian(kepRes.data[0] || null);
        setSummary(sumRes.data);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <Layout>
      <div className="page-content">
        {loading ? (
          <LoadingSkeleton />
        ) : (
          <>
            <div className="page-header">
              <div>
                <div className="page-title">{kedeputian?.nama || 'Dashboard'}</div>
                <div className="page-subtitle">{kedeputian?.short_name}</div>
              </div>
            </div>

            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', maxWidth: 600, marginBottom: 32 }}>
              <div className="stat-card">
                <div className="stat-label">Total FTE</div>
                <div className="stat-value" style={{ fontSize: 22, color: 'var(--terakota)' }}>
                  {(summary?.total_fte || 0).toFixed(2)}
                </div>
                <div className="stat-sub">FTE keseluruhan</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Total Headcount</div>
                <div className="stat-value">{summary?.total_headcount || 0}</div>
                <div className="stat-sub">orang dibutuhkan</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Total SOP</div>
                <div className="stat-value" style={{ color: 'var(--khatulistiwa)' }}>
                  {summary?.total_sop || 0}
                </div>
                <div className="stat-sub">SOP terdaftar</div>
              </div>
            </div>

            <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 style={{ fontSize: 15, fontWeight: 700 }}>Breakdown per Direktorat</h2>
            </div>

            {!kedeputian?.direktorats?.length ? (
              <div className="empty-state">
                <div className="empty-icon">🏢</div>
                <div className="empty-title">Belum ada direktorat</div>
                <div className="empty-desc">Tambahkan direktorat melalui halaman Struktur Organisasi.</div>
                <button className="btn-primary" onClick={() => navigate('/setup')}>Buka Struktur</button>
              </div>
            ) : (
              <div style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 10,
                overflow: 'hidden',
              }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                      {['Kode', 'Nama Direktorat', 'Tim', 'SOP', 'Total FTE', 'Headcount'].map(h => (
                        <th key={h} style={{
                          padding: '10px 16px', textAlign: 'left',
                          fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                          textTransform: 'uppercase', letterSpacing: '0.06em',
                        }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {kedeputian.direktorats.map(dir => (
                      <tr
                        key={dir.id}
                        onClick={() => navigate(`/direktorat/${dir.id}`)}
                        style={{
                          borderBottom: '1px solid var(--border-default)',
                          cursor: 'pointer',
                          transition: 'background 0.1s',
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ padding: '12px 16px' }}>
                          <span className="badge badge-blue">{dir.kode}</span>
                        </td>
                        <td style={{ padding: '12px 16px', fontWeight: 600 }}>{dir.nama}</td>
                        <td style={{ padding: '12px 16px', color: 'var(--text-secondary)' }}>{dir.tim_count || 0}</td>
                        <td style={{ padding: '12px 16px', color: 'var(--text-secondary)' }}>{dir.sop_count || 0}</td>
                        <td style={{ padding: '12px 16px' }}>
                          <span className="fte-value">{(dir.total_fte || 0).toFixed(4)}</span>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: 18, color: 'var(--jagawana)' }}>
                            {dir.headcount || 0}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}

function LoadingSkeleton() {
  return (
    <div style={{ padding: 32 }}>
      <div className="skeleton" style={{ height: 28, width: 300, marginBottom: 8 }} />
      <div className="skeleton" style={{ height: 16, width: 180, marginBottom: 32 }} />
      <div style={{ display: 'flex', gap: 12, marginBottom: 32 }}>
        {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 80, flex: 1 }} />)}
      </div>
      <div className="skeleton" style={{ height: 200 }} />
    </div>
  );
}
