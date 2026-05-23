import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getKedeputianList } from '../lib/api';

export function Sidebar({ open, onToggle }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [kedeputian, setKedeputian] = useState(null);
  const [expanded, setExpanded] = useState({});

  const fetchKedeputian = () => {
    getKedeputianList()
      .then(res => setKedeputian(res.data[0] || null))
      .catch(() => {});
  };

  useEffect(() => {
    fetchKedeputian();
  }, [location.pathname]);

  useEffect(() => {
    window.addEventListener('sigabk:fte-updated', fetchKedeputian);
    return () => window.removeEventListener('sigabk:fte-updated', fetchKedeputian);
  }, []);

  const toggleDir = (id) =>
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  const isActive = (path) =>
    location.pathname === path || location.pathname.startsWith(path + '/');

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
      transform: open ? 'translateX(0)' : 'translateX(-100%)',
      transition: 'transform 0.25s ease',
      zIndex: 100,
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 16px',
        borderBottom: '1px solid var(--border-default)',
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--terakota)', letterSpacing: '-0.02em' }}>
            SIGABK
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>
            {kedeputian?.short_name || 'Analisis Beban Kerja'}
          </div>
        </div>
        <button
          onClick={onToggle}
          title="Tutup sidebar"
          style={{
            background: 'transparent',
            border: '1px solid var(--border-default)',
            borderRadius: 6, padding: '4px 8px',
            color: 'var(--text-muted)', fontSize: 14, cursor: 'pointer',
            lineHeight: 1, flexShrink: 0,
          }}
        >
          ‹
        </button>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '10px 0' }}>
        <NavItem to="/" label="Dashboard" icon="⊞" active={location.pathname === '/'} />
        <NavItem to="/setup" label="Struktur Organisasi" icon="⚙" active={isActive('/setup')} />

        {kedeputian && (
          <div style={{ marginTop: 14 }}>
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
                {/* Direktorat row */}
                <div
                  onClick={() => toggleDir(dir.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '7px 16px',
                    cursor: 'pointer',
                    background: isActive(`/direktorat/${dir.id}`) ? 'var(--terakota-alpha)' : 'transparent',
                    borderRadius: 6,
                    margin: '1px 8px',
                  }}
                >
                  <Link
                    to={`/direktorat/${dir.id}`}
                    onClick={e => e.stopPropagation()}
                    style={{
                      flex: 1,
                      fontWeight: 600,
                      fontSize: 13,
                      color: isActive(`/direktorat/${dir.id}`) ? 'var(--terakota)' : 'var(--text-secondary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {dir.kode}
                  </Link>
                  <span style={{
                    fontSize: 10, color: 'var(--text-muted)', flexShrink: 0,
                    marginLeft: 6, transition: 'transform 0.15s',
                    display: 'inline-block',
                    transform: expanded[dir.id] ? 'rotate(90deg)' : 'rotate(0deg)',
                  }}>
                    ›
                  </span>
                </div>

                {/* Tim sub-items */}
                {expanded[dir.id] && (
                  <div style={{ paddingBottom: 4 }}>
                    {dir.tims?.length === 0 && (
                      <div style={{ padding: '4px 16px 4px 32px', fontSize: 11, color: 'var(--text-muted)' }}>
                        Belum ada Tim
                      </div>
                    )}
                    {dir.tims?.map(tim => (
                      <Link
                        key={tim.id}
                        to={`/tim/${tim.id}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '5px 16px 5px 30px',
                          fontSize: 12,
                          color: isActive(`/tim/${tim.id}`) ? 'var(--jagawana)' : 'var(--text-muted)',
                          background: isActive(`/tim/${tim.id}`) ? 'var(--jagawana-alpha)' : 'transparent',
                          borderRadius: 6,
                          margin: '1px 8px',
                          textDecoration: 'none',
                        }}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {tim.kode}
                        </span>
                        <span style={{
                          fontSize: 10, fontFamily: 'var(--font-mono)',
                          color: 'var(--terakota)', flexShrink: 0, marginLeft: 4,
                        }}>
                          {(tim.total_fte || 0).toFixed(2)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </nav>

      {/* Footer */}
      <div style={{
        padding: '10px 14px',
        borderTop: '1px solid var(--border-default)',
        flexShrink: 0,
      }}>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>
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
        padding: '7px 16px',
        fontSize: 13, fontWeight: 600,
        color: active ? 'var(--terakota)' : 'var(--text-secondary)',
        background: active ? 'var(--terakota-alpha)' : 'transparent',
        borderRadius: 6, margin: '1px 8px',
        textDecoration: 'none',
      }}
    >
      <span style={{ fontSize: 14 }}>{icon}</span>
      {label}
    </Link>
  );
}
