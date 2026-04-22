import { Link } from 'react-router-dom';

export function Breadcrumb({ items }) {
  return (
    <nav style={{
      display: 'flex', alignItems: 'center', gap: 6,
      fontSize: 12, color: 'var(--text-muted)', marginBottom: 16,
    }}>
      {items.map((item, i) => (
        <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {i > 0 && <span style={{ opacity: 0.5 }}>›</span>}
          {item.href ? (
            <Link
              to={item.href}
              style={{ color: 'var(--text-secondary)', fontWeight: 500 }}
            >
              {item.label}
            </Link>
          ) : (
            <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
