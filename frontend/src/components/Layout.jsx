import { useState } from 'react';
import { Sidebar } from './Sidebar';

export function Layout({ children }) {
  const [open, setOpen] = useState(
    () => localStorage.getItem('sidebarOpen') !== 'false'
  );

  const toggle = () => {
    const next = !open;
    setOpen(next);
    localStorage.setItem('sidebarOpen', String(next));
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar open={open} onToggle={toggle} />

      {!open && (
        <button
          onClick={toggle}
          title="Buka sidebar"
          style={{
            position: 'fixed', top: 14, left: 14, zIndex: 200,
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 8, padding: '6px 10px',
            color: 'var(--terakota)', fontSize: 16, cursor: 'pointer',
            lineHeight: 1,
          }}
        >
          ☰
        </button>
      )}

      <main style={{
        marginLeft: open ? 'var(--sidebar-width)' : '0',
        flex: 1,
        overflowY: 'auto',
        minHeight: '100vh',
        transition: 'margin-left 0.25s ease',
      }}>
        {children}
      </main>
    </div>
  );
}
