export function FteBadge({ fte, showHeadcount = false }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <span className="fte-value">{(fte || 0).toFixed(4)} FTE</span>
      {showHeadcount && (
        <span className="headcount-value">{Math.ceil(fte || 0)}</span>
      )}
    </div>
  );
}
