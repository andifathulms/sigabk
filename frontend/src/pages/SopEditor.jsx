import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Breadcrumb } from '../components/Breadcrumb';
import { FactorSelect } from '../components/FactorSelect';
import { getSOP, getAktivitasBySOP, createAktivitas, patchAktivitas, deleteAktivitas, getKedeputianList, getDirektorat, getTim } from '../lib/api';
import { calcTe, calcFteFromActivities, FACTOR_OPTIONS, isExcluded } from '../lib/calc';

const SAVE_DELAY = 600;

const TIER_COLORS = {
  bad: 'var(--tier-bad)', mid: 'var(--tier-mid)', good: 'var(--tier-good)',
  excluded: 'var(--tier-excluded)', neutral: 'var(--tier-neutral)',
};

function SaveStatus({ status }) {
  const map = {
    idle: { text: '', color: 'transparent' },
    saving: { text: '● Menyimpan...', color: 'var(--terakota)' },
    saved: { text: '✓ Tersimpan', color: 'var(--jagawana)' },
    error: { text: '✗ Gagal menyimpan', color: 'var(--saka)' },
  };
  const s = map[status] || map.idle;
  return <span style={{ fontSize: 12, color: s.color, fontWeight: 500 }}>{s.text}</span>;
}

function FactorLabel({ field, value }) {
  const options = FACTOR_OPTIONS[field];
  const match = options.find(o => parseFloat(o.value) === parseFloat(value));
  const color = TIER_COLORS[match?.tier] || 'var(--text-secondary)';
  return (
    <span style={{ color, fontWeight: 600, fontSize: 12 }}>
      {match?.label || value}
    </span>
  );
}

export default function SopEditor() {
  const { id } = useParams();
  const [sop, setSop] = useState(null);
  const [aktivitas, setAktivitas] = useState([]);
  const [breadcrumbData, setBreadcrumbData] = useState({ kedeputian: null, direktorat: null, tim: null, probis: null });
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState('idle');
  const [viewMode, setViewMode] = useState('editor'); // 'editor' | 'read'

  useEffect(() => {
    const fetchAll = async () => {
      const sopRes = await getSOP(id);
      const s = sopRes.data;
      setSop(s);

      const aktivRes = await getAktivitasBySOP(id);
      setAktivitas(aktivRes.data);

      try {
        const api = (await import('../lib/api')).default;
        const probisRes = await api.get(`/probis/${s.probis}/`);
        const probis = probisRes.data;
        const timRes = await getTim(probis.tim);
        const tim = timRes.data;
        const dirRes = await getDirektorat(tim.direktorat);
        const dir = dirRes.data;
        const kepRes = await getKedeputianList();
        setBreadcrumbData({ kedeputian: kepRes.data[0], direktorat: dir, tim, probis });
      } catch {}
    };

    fetchAll().finally(() => setLoading(false));
  }, [id]);

  const doSave = useCallback(async (aktivitasId, data) => {
    setSaveStatus('saving');
    try {
      await patchAktivitas(aktivitasId, data);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
      window.dispatchEvent(new CustomEvent('sigabk:fte-updated'));
    } catch {
      setSaveStatus('error');
    }
  }, []);

  const handleChange = (aktivitasId, field, value) => {
    setAktivitas(prev => prev.map(a =>
      a.id === aktivitasId ? { ...a, [field]: value } : a
    ));
    setSaveStatus('saving');
    clearTimeout(window[`save_${aktivitasId}`]);
    window[`save_${aktivitasId}`] = setTimeout(() => {
      doSave(aktivitasId, { [field]: value });
    }, SAVE_DELAY);
  };

  const handleAddRow = async () => {
    const res = await createAktivitas({
      sop: id,
      urutan: aktivitas.length + 1,
      kegiatan: '',
      output: '',
      t_sop: '0',
      v: '0',
      cf: '1.0',
      af: '1.0',
      bf: '1.0',
      pf: '1.0',
      ef: 1,
    });
    setAktivitas(prev => [...prev, res.data]);
  };

  const handleDelete = async (aktivitasId) => {
    if (!confirm('Hapus aktivitas ini?')) return;
    await deleteAktivitas(aktivitasId);
    setAktivitas(prev => prev.filter(a => a.id !== aktivitasId));
  };

  const totalFte = calcFteFromActivities(aktivitas);
  const totalTe = aktivitas.reduce((s, a) => s + calcTe(a), 0);

  const { kedeputian, direktorat, tim, probis } = breadcrumbData;

  if (loading) return <Layout><div style={{ padding: 32 }}><div className="skeleton" style={{ height: 500 }} /></div></Layout>;

  return (
    <Layout>
      <div style={{ padding: '24px 28px', maxWidth: 1400 }}>
        <Breadcrumb items={[
          { label: kedeputian?.short_name || 'Kedeputian', href: '/' },
          { label: direktorat?.kode, href: `/direktorat/${direktorat?.id}` },
          { label: tim?.kode, href: `/tim/${tim?.id}` },
          { label: probis?.kode },
          { label: sop?.kode },
        ].filter(i => i.label)} />

        {/* Page header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, gap: 16 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{sop?.nama}</div>
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 12 }}>
              <span className="badge badge-blue">{sop?.kode}</span>
              <span className="fte-value">{totalFte.toFixed(4)} FTE</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {viewMode === 'editor' && <SaveStatus status={saveStatus} />}

            {/* View toggle */}
            <div style={{
              display: 'flex',
              background: 'var(--bg-input)',
              border: '1px solid var(--border-default)',
              borderRadius: 8, padding: 3, gap: 2,
            }}>
              <ViewToggleBtn active={viewMode === 'editor'} onClick={() => setViewMode('editor')} label="✏ Edit" />
              <ViewToggleBtn active={viewMode === 'read'} onClick={() => setViewMode('read')} label="👁 Baca" />
            </div>

            {viewMode === 'editor' && (
              <button className="btn-primary" onClick={handleAddRow}>+ Tambah Aktivitas</button>
            )}
          </div>
        </div>

        {/* Table */}
        {viewMode === 'editor' ? (
          <EditorTable
            aktivitas={aktivitas}
            handleChange={handleChange}
            handleDelete={handleDelete}
            totalTe={totalTe}
            totalFte={totalFte}
          />
        ) : (
          <ReadTable aktivitas={aktivitas} totalTe={totalTe} totalFte={totalFte} />
        )}

        <FactorReference />
      </div>
    </Layout>
  );
}

function ViewToggleBtn({ active, onClick, label }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: active ? 'var(--bg-card)' : 'transparent',
        border: active ? '1px solid var(--border-default)' : '1px solid transparent',
        borderRadius: 6, padding: '5px 12px',
        fontSize: 12, fontWeight: 600,
        color: active ? 'var(--text-primary)' : 'var(--text-muted)',
        cursor: 'pointer',
      }}
    >
      {label}
    </button>
  );
}

const STICKY_COL = {
  1: { left: 0, width: 36 },
  2: { left: 36, width: 200 },
  3: { left: 236, width: 140 },
};

function stickyTh(col) {
  return {
    padding: '8px 10px', textAlign: 'left',
    fontSize: 10, fontWeight: 700, color: 'var(--text-muted)',
    textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap',
    position: 'sticky', left: STICKY_COL[col].left, zIndex: 4,
    background: 'var(--bg-card)',
    borderRight: col === 3 ? '1px solid var(--border-default)' : undefined,
  };
}

function stickyTd(col, extra = {}) {
  return {
    padding: '6px 10px',
    position: 'sticky', left: STICKY_COL[col].left, zIndex: 2,
    background: 'var(--bg-app)',
    borderRight: col === 3 ? '1px solid var(--border-default)' : undefined,
    ...extra,
  };
}

/* ─── Editor Table ─────────────────────────────────────────── */
function EditorTable({ aktivitas, handleChange, handleDelete, totalTe, totalFte }) {
  return (
    <div style={{ overflowX: 'auto', borderRadius: 10, border: '1px solid var(--border-default)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, minWidth: 1100 }}>
        <thead style={{ position: 'sticky', top: 0, zIndex: 3 }}>
          <tr style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-default)' }}>
            <th style={stickyTh(1)}>No</th>
            <th style={stickyTh(2)}>Kegiatan</th>
            <th style={stickyTh(3)}>Output</th>
            {['T_SOP (mnt)', 'V', 'Cf', 'Af', 'Bf', 'Pf', 'Ef', 'Te (mnt)', 'FTE', ''].map(h => (
              <th key={h} style={{
                padding: '8px 10px', textAlign: 'left',
                fontSize: 10, fontWeight: 700, color: 'var(--text-muted)',
                textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap',
                background: 'var(--bg-card)',
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {aktivitas.length === 0 && (
            <tr>
              <td colSpan={13} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
                Belum ada aktivitas. Klik "+ Tambah Aktivitas" untuk mulai.
              </td>
            </tr>
          )}
          {aktivitas.map((a, idx) => {
            const excluded = isExcluded(a);
            const te = calcTe(a);
            const fte = te / 79200;
            const rowBg = excluded ? 'rgba(238, 47, 36, 0.06)' : 'var(--bg-app)';
            return (
              <tr
                key={a.id}
                style={{
                  borderBottom: '1px solid var(--border-default)',
                  opacity: excluded ? 0.7 : 1,
                }}
              >
                <td style={stickyTd(1, { color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', background: rowBg })}>
                  {idx + 1}
                </td>
                <td style={stickyTd(2, { padding: '4px 6px', minWidth: 200, background: rowBg })}>
                  <input value={a.kegiatan} onChange={e => handleChange(a.id, 'kegiatan', e.target.value)}
                    tabIndex={idx * 10 + 1}
                    style={{ width: '100%', minWidth: 180 }} placeholder="Nama aktivitas" />
                </td>
                <td style={stickyTd(3, { padding: '4px 6px', minWidth: 140, background: rowBg })}>
                  <input value={a.output} onChange={e => handleChange(a.id, 'output', e.target.value)}
                    tabIndex={idx * 10 + 2}
                    style={{ width: '100%', minWidth: 120 }} placeholder="Output" />
                </td>
                <td style={{ padding: '4px 6px' }}>
                  <input type="number" value={a.t_sop} onChange={e => handleChange(a.id, 't_sop', e.target.value)}
                    tabIndex={idx * 10 + 3}
                    style={{ width: 80 }} min="0" />
                </td>
                <td style={{ padding: '4px 6px' }}>
                  <input type="number" value={a.v} onChange={e => handleChange(a.id, 'v', e.target.value)}
                    tabIndex={idx * 10 + 4}
                    style={{ width: 80 }} min="0" />
                </td>
                <td style={{ padding: '4px 6px' }}>
                  <FactorSelect field="cf" value={a.cf} onChange={(f, v) => handleChange(a.id, f, v)} options={FACTOR_OPTIONS.cf} compact />
                </td>
                <td style={{ padding: '4px 6px' }}>
                  <FactorSelect field="af" value={a.af} onChange={(f, v) => handleChange(a.id, f, v)} options={FACTOR_OPTIONS.af} compact />
                </td>
                <td style={{ padding: '4px 6px' }}>
                  <FactorSelect field="bf" value={a.bf} onChange={(f, v) => handleChange(a.id, f, v)} options={FACTOR_OPTIONS.bf} compact />
                </td>
                <td style={{ padding: '4px 6px' }}>
                  <FactorSelect field="pf" value={a.pf} onChange={(f, v) => handleChange(a.id, f, v)} options={FACTOR_OPTIONS.pf} compact />
                </td>
                <td style={{ padding: '4px 6px' }}>
                  <FactorSelect field="ef" value={String(a.ef)} onChange={(f, v) => handleChange(a.id, f, v)} options={FACTOR_OPTIONS.ef} compact />
                </td>
                <td style={{ padding: '6px 10px', fontFamily: 'var(--font-mono)', fontSize: 11, color: excluded ? 'var(--text-muted)' : 'var(--text-secondary)' }}>
                  {excluded ? '—' : te.toFixed(1)}
                </td>
                <td style={{ padding: '6px 10px', fontFamily: 'var(--font-mono)', fontSize: 11, color: excluded ? 'var(--text-muted)' : 'var(--terakota)', fontWeight: 600 }}>
                  {excluded ? '—' : fte.toFixed(4)}
                </td>
                <td style={{ padding: '4px 6px' }}>
                  <button className="btn-danger" onClick={() => handleDelete(a.id)}>✕</button>
                </td>
              </tr>
            );
          })}
        </tbody>
        {aktivitas.length > 0 && (
          <tfoot>
            <tr style={{ background: 'var(--bg-card)', borderTop: '2px solid var(--border-default)' }}>
              <td colSpan={10} style={{ padding: '8px 10px', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Total
              </td>
              <td style={{ padding: '8px 10px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-secondary)' }}>
                {totalTe.toFixed(1)}
              </td>
              <td style={{ padding: '8px 10px' }}>
                <span className="fte-value">{totalFte.toFixed(4)}</span>
              </td>
              <td />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

/* ─── Read Table ───────────────────────────────────────────── */
function ReadTable({ aktivitas, totalTe, totalFte }) {
  const headers = ['No', 'Kegiatan', 'Output', 'T_SOP', 'V', 'Cf', 'Af', 'Bf', 'Pf', 'Ef', 'Te (mnt)', 'FTE'];
  const thStyle = {
    padding: '10px 14px', textAlign: 'left',
    fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
    textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap',
    borderBottom: '2px solid var(--border-default)',
  };

  return (
    <div style={{ overflowX: 'auto', borderRadius: 10, border: '1px solid var(--border-default)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ background: 'var(--bg-card)' }}>
            {headers.map(h => <th key={h} style={thStyle}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {aktivitas.length === 0 && (
            <tr>
              <td colSpan={12} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
                Belum ada aktivitas.
              </td>
            </tr>
          )}
          {aktivitas.map((a, idx) => {
            const excluded = isExcluded(a);
            const te = calcTe(a);
            const fte = te / 79200;
            const rowBg = excluded ? 'rgba(238, 47, 36, 0.05)' : idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)';
            const tdStyle = {
              padding: '10px 14px',
              borderBottom: '1px solid var(--border-default)',
              verticalAlign: 'top',
              opacity: excluded ? 0.6 : 1,
            };

            return (
              <tr key={a.id} style={{ background: rowBg }}>
                <td style={{ ...tdStyle, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', width: 36 }}>
                  {idx + 1}
                </td>
                <td style={{ ...tdStyle, fontWeight: 500, maxWidth: 260, lineHeight: 1.5 }}>
                  {a.kegiatan || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>—</span>}
                </td>
                <td style={{ ...tdStyle, color: 'var(--text-secondary)', maxWidth: 200, lineHeight: 1.5 }}>
                  {a.output || <span style={{ color: 'var(--text-muted)' }}>—</span>}
                </td>
                <td style={{ ...tdStyle, fontFamily: 'var(--font-mono)', textAlign: 'right', width: 72 }}>
                  {parseFloat(a.t_sop).toLocaleString()}
                </td>
                <td style={{ ...tdStyle, fontFamily: 'var(--font-mono)', textAlign: 'right', width: 60 }}>
                  {parseFloat(a.v).toLocaleString()}
                </td>
                <td style={{ ...tdStyle, width: 110 }}><FactorLabel field="cf" value={a.cf} /></td>
                <td style={{ ...tdStyle, width: 130 }}><FactorLabel field="af" value={a.af} /></td>
                <td style={{ ...tdStyle, width: 110 }}><FactorLabel field="bf" value={a.bf} /></td>
                <td style={{ ...tdStyle, width: 130 }}><FactorLabel field="pf" value={a.pf} /></td>
                <td style={{ ...tdStyle, width: 120 }}><FactorLabel field="ef" value={String(a.ef)} /></td>
                <td style={{ ...tdStyle, fontFamily: 'var(--font-mono)', textAlign: 'right', color: excluded ? 'var(--text-muted)' : 'var(--text-secondary)', width: 90 }}>
                  {excluded ? '—' : te.toFixed(1)}
                </td>
                <td style={{ ...tdStyle, fontFamily: 'var(--font-mono)', textAlign: 'right', fontWeight: 700, color: excluded ? 'var(--text-muted)' : 'var(--terakota)', width: 90 }}>
                  {excluded ? '—' : fte.toFixed(4)}
                </td>
              </tr>
            );
          })}
        </tbody>
        {aktivitas.length > 0 && (
          <tfoot>
            <tr style={{ background: 'var(--bg-card)' }}>
              <td colSpan={10} style={{ padding: '10px 14px', fontWeight: 700, fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', borderTop: '2px solid var(--border-default)' }}>
                Total
              </td>
              <td style={{ padding: '10px 14px', fontFamily: 'var(--font-mono)', fontWeight: 700, textAlign: 'right', color: 'var(--text-secondary)', borderTop: '2px solid var(--border-default)' }}>
                {totalTe.toFixed(1)}
              </td>
              <td style={{ padding: '10px 14px', borderTop: '2px solid var(--border-default)', textAlign: 'right' }}>
                <span className="fte-value">{totalFte.toFixed(4)}</span>
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

/* ─── Factor Reference ─────────────────────────────────────── */
function FactorReference() {
  const [open, setOpen] = useState(
    () => localStorage.getItem('sigabk_factorRef_open') !== 'false'
  );

  const toggle = () => {
    const next = !open;
    setOpen(next);
    localStorage.setItem('sigabk_factorRef_open', String(next));
  };

  const factors = [
    { name: 'Cf — Clustering Factor', options: FACTOR_OPTIONS.cf },
    { name: 'Af — Automation Factor', options: FACTOR_OPTIONS.af },
    { name: 'Bf — Batching Factor', options: FACTOR_OPTIONS.bf },
    { name: 'Pf — Participation Factor', options: FACTOR_OPTIONS.pf },
    { name: 'Ef — Execution Flag', options: FACTOR_OPTIONS.ef },
  ];

  return (
    <div style={{ marginTop: 32 }}>
      <button
        onClick={toggle}
        style={{
          background: 'transparent', border: 'none', padding: 0,
          display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer',
          marginBottom: open ? 12 : 0,
        }}
      >
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Referensi Faktor
        </span>
        <span style={{
          fontSize: 10, color: 'var(--text-muted)',
          transform: open ? 'rotate(90deg)' : 'rotate(0deg)',
          display: 'inline-block', transition: 'transform 0.15s',
        }}>›</span>
      </button>
      {open && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
        {factors.map(f => (
          <div key={f.name} style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 8, padding: '12px 14px',
          }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>
              {f.name}
            </div>
            {/* 2-column grid: label | desc — both left-aligned */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'max-content 1fr',
              columnGap: 14,
              rowGap: 5,
              alignItems: 'baseline',
            }}>
              {f.options.map((o, i) => [
                <span key={`l${i}`} style={{ color: TIER_COLORS[o.tier] || 'var(--text-secondary)', fontWeight: 700, fontSize: 11, whiteSpace: 'nowrap' }}>
                  {o.label}
                </span>,
                <span key={`d${i}`} style={{ color: 'var(--text-muted)', fontSize: 11, lineHeight: 1.4 }}>
                  {o.desc}
                </span>,
              ])}
            </div>
          </div>
        ))}
      </div>}
    </div>
  );
}
