const TIER_COLORS = {
  bad: 'var(--tier-bad)',
  mid: 'var(--tier-mid)',
  good: 'var(--tier-good)',
  excluded: 'var(--tier-excluded)',
  neutral: 'var(--tier-neutral)',
};

export function FactorSelect({ field, value, onChange, options, compact = false }) {
  const current = options.find(o => parseFloat(o.value) === parseFloat(value));
  const tierColor = TIER_COLORS[current?.tier] || 'var(--text-secondary)';
  // Normalize to match how React renders numeric option values ("1.0" → "1")
  const normalizedValue = String(parseFloat(value));

  return (
    <select
      value={normalizedValue}
      onChange={e => onChange(field, e.target.value)}
      title={compact ? (current?.label || '') : undefined}
      style={{
        color: tierColor,
        borderColor: tierColor + '60',
        minWidth: compact ? 64 : 130,
        fontWeight: 600,
        fontSize: 12,
        fontFamily: compact ? 'var(--font-mono)' : undefined,
      }}
    >
      {options.map((o, i) => (
        <option key={`${o.value}-${i}`} value={o.value}>
          {compact ? String(parseFloat(o.value)) : o.label}
        </option>
      ))}
    </select>
  );
}
