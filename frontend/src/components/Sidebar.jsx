import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getKedeputianList } from '../lib/api';

export function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [kedeputian, setKedeputian] = useState(null);
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    getKedeputianList()
      .then(res => setKedeputian(res.data[0] || null))
      .catch(() => {});
  }, [location.pathname]);

  const toggleDir = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <aside style={{
      width: 'var(--sidebar-width)',
      background: 'var(--bg-sidebar)',
      borderRight: '1px solid var(--border-default)',
      height: '100vh',
      position: 'fixed',
      left: 0, top: 0,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--border-default)',
        flexShrink: 0,
      }}>
        <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--terakota)', letterSpacing: '-0.02em' }}>
          SIGABK
        </div>
        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
          {kedeputian?.short_name || 'Analisis Beban Kerja'}
        </div>
      </div>

      <nav style={{ flex: 1, overflowY: 'auto', padding: '12px 0' }}>
        <NavItem to="/" label="Dashboard" icon="⊞" active={location.pathname === '/'} />
        <NavItem to="/setup" label="Struktur Organisasi" icon="⚙" active={isActive('/setup')} />

        {kedeputian && (
          <div style={{ marginTop: 16 }}>
            <div style={{
              padding: '4px 16px',
              fontSize: 10, fontWeight: 700,
              color: 'var(--text-muted)',
              textTransform: 'uppercase', letterSpacing: '0.08em',
            }}>
              Direktorat
            </div>
            {kedeputian.direktorats?.map(dir => (
              <div key={dir.id}>
                <div
                  onClick={() => toggleDir(dir.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 16px',
                    cursor: 'pointer',
                    fontSize: 13,
                    color: isActive(`/direktorat/${dir.id}`) ? 'var(--terakota)' : 'var(--text-secondary)',
                    background: isActive(`/direktorat/${dir.id}`) ? 'var(--terakota-alpha)' : 'transparent',
                  }}
                >
                  <Link
                    to={`/direktorat/${dir.id}`}
                    onClick={e => e.stopPropagation()}
                    style={{
                      flex: 1,
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {dir.kode}
                  </Link>
                  <span style={{ fontSize: 10, marginLeft: 4, opacity: 0.5 }}>
                    {expanded[dir.id] ? '▲' : '▼'}
                  </span>
                </div>

                {expanded[dir.id] && dir.tims?.map(tim => (
                  <Link
                    key={tim.id}
                    to={`/tim/${tim.id}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '5px 16px 5px 28px',
                      fontSize: 12,
                      color: isActive(`/tim/${tim.id}`) ? 'var(--jagawana)' : 'var(--text-muted)',
                      background: isActive(`/tim/${tim.id}`) ? 'var(--jagawana-alpha)' : 'transparent',
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {tim.kode}
                    </span>
                    <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--terakota)', flexShrink: 0, marginLeft: 4 }}>
                      {(tim.total_fte || 0).toFixed(2)}
                    </span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        )}
      </nav>

      <div style={{
        padding: '12px 16px',
        borderTop: '1px solid var(--border-default)',
        flexShrink: 0,
      }}>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
          {user?.username}
        </div>
        <button
          className="btn-secondary"
          onClick={logout}
          style={{ width: '100%', fontSize: 12, padding: '6px 12px' }}
        >
          Keluar
        </button>
      </div>
    </aside>
  );
}

function NavItem({ to, label, icon, active }) {
  return (
    <Link
      to={to}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '8px 16px',
        fontSize: 13, fontWeight: 600,
        color: active ? 'var(--terakota)' : 'var(--text-secondary)',
        background: active ? 'var(--terakota-alpha)' : 'transparent',
        borderRadius: 6,
        margin: '1px 8px',
        textDecoration: 'none',
      }}
    >
      <span style={{ fontSize: 14 }}>{icon}</span>
      {label}
    </Link>
  );
}
