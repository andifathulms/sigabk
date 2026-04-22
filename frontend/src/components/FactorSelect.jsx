const TIER_COLORS = {
  bad: 'var(--tier-bad)',
  mid: 'var(--tier-mid)',
  good: 'var(--tier-good)',
  excluded: 'var(--tier-excluded)',
  neutral: 'var(--tier-neutral)',
};

export function FactorSelect({ field, value, onChange, options }) {
  const current = options.find(o => parseFloat(o.value) === parseFloat(value));
  const tierColor = TIER_COLORS[current?.tier] || 'var(--text-secondary)';

  return (
    <select
      value={value}
      onChange={e => onChange(field, e.target.value)}
      style={{
        color: tierColor,
        borderColor: tierColor + '60',
        minWidth: 130,
        fontWeight: 600,
        fontSize: 12,
      }}
    >
      {options.map((o, i) => (
        <option key={`${o.value}-${i}`} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
