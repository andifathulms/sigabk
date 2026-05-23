import { Link } from 'react-router-dom';

export function Breadcrumb({ items }) {
  // For 5+ items collapse the middle to a single "..." placeholder
  let visible = items;
  if (items.length >= 5) {
    visible = [
      items[0],
      { label: '…', href: null, ellipsis: true },
      ...items.slice(-2),
    ];
  }

  return (
    <nav style={{
      display: 'flex', alignItems: 'center', gap: 6,
      fontSize: 12, color: 'var(--text-muted)', marginBottom: 16,
      flexWrap: 'nowrap', overflow: 'hidden',
    }}>
      {visible.map((item, i) => (
        <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flexShrink: item.ellipsis ? 0 : 1 }}>
          {i > 0 && <span style={{ opacity: 0.5, flexShrink: 0 }}>›</span>}
          {item.ellipsis ? (
            <span style={{ color: 'var(--text-muted)', letterSpacing: '0.05em' }}>…</span>
          ) : item.href ? (
            <Link
              to={item.href}
              style={{
                color: 'var(--text-secondary)', fontWeight: 500,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}
            >
              {item.label}
            </Link>
          ) : (
            <span style={{
              color: 'var(--text-primary)', fontWeight: 600,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
