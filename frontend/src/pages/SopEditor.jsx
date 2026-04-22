import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Breadcrumb } from '../components/Breadcrumb';
import { FactorSelect } from '../components/FactorSelect';
import { getSOP, getAktivitasBySOP, createAktivitas, patchAktivitas, deleteAktivitas, getKedeputianList, getDirektorat, getTim } from '../lib/api';
import { calcTe, calcFteFromActivities, FACTOR_OPTIONS, isExcluded } from '../lib/calc';

const SAVE_DELAY = 600;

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

export default function SopEditor() {
  const { id } = useParams();
  const [sop, setSop] = useState(null);
  const [aktivitas, setAktivitas] = useState([]);
  const [breadcrumbData, setBreadcrumbData] = useState({ kedeputian: null, direktorat: null, tim: null, probis: null });
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState('idle');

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
      <div style={{ padding: '24px 28px' }}>
        <Breadcrumb items={[
          { label: kedeputian?.short_name || 'Kedeputian', href: '/' },
          { label: direktorat?.kode, href: `/direktorat/${direktorat?.id}` },
          { label: tim?.kode, href: `/tim/${tim?.id}` },
          { label: probis?.kode },
          { label: sop?.kode },
        ].filter(i => i.label)} />

        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, gap: 16 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{sop?.nama}</div>
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 12 }}>
              <span className="badge badge-blue">{sop?.kode}</span>
              <span className="fte-value">{totalFte.toFixed(4)} FTE</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <SaveStatus status={saveStatus} />
            <button className="btn-primary" onClick={handleAddRow}>+ Tambah Aktivitas</button>
          </div>
        </div>

        <div style={{ overflowX: 'auto', borderRadius: 10, border: '1px solid var(--border-default)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, minWidth: 1100 }}>
            <thead>
              <tr style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-default)' }}>
                {['No', 'Kegiatan', 'Output', 'T_SOP (mnt)', 'V', 'Cf', 'Af', 'Bf', 'Pf', 'Ef', 'Te (mnt)', 'FTE', ''].map(h => (
                  <th key={h} style={{
                    padding: '8px 10px', textAlign: 'left',
                    fontSize: 10, fontWeight: 700, color: 'var(--text-muted)',
                    textTransform: 'uppercase', letterSpacing: '0.06em',
                    whiteSpace: 'nowrap',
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
                return (
                  <tr
                    key={a.id}
                    style={{
                      borderBottom: '1px solid var(--border-default)',
                      background: excluded ? 'rgba(238, 47, 36, 0.06)' : 'transparent',
                      opacity: excluded ? 0.7 : 1,
                    }}
                  >
                    <td style={{ padding: '6px 10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      {idx + 1}
                    </td>
                    <td style={{ padding: '4px 6px', minWidth: 200 }}>
                      <input
                        value={a.kegiatan}
                        onChange={e => handleChange(a.id, 'kegiatan', e.target.value)}
                        style={{ width: '100%', minWidth: 180 }}
                        placeholder="Nama aktivitas"
                      />
                    </td>
                    <td style={{ padding: '4px 6px', minWidth: 140 }}>
                      <input
                        value={a.output}
                        onChange={e => handleChange(a.id, 'output', e.target.value)}
                        style={{ width: '100%', minWidth: 120 }}
                        placeholder="Output"
                      />
                    </td>
                    <td style={{ padding: '4px 6px' }}>
                      <input
                        type="number"
                        value={a.t_sop}
                        onChange={e => handleChange(a.id, 't_sop', e.target.value)}
                        style={{ width: 80 }}
                        min="0"
                      />
                    </td>
                    <td style={{ padding: '4px 6px' }}>
                      <input
                        type="number"
                        value={a.v}
                        onChange={e => handleChange(a.id, 'v', e.target.value)}
                        style={{ width: 80 }}
                        min="0"
                      />
                    </td>
                    <td style={{ padding: '4px 6px' }}>
                      <FactorSelect field="cf" value={a.cf} onChange={(f, v) => handleChange(a.id, f, v)} options={FACTOR_OPTIONS.cf} />
                    </td>
                    <td style={{ padding: '4px 6px' }}>
                      <FactorSelect field="af" value={a.af} onChange={(f, v) => handleChange(a.id, f, v)} options={FACTOR_OPTIONS.af} />
                    </td>
                    <td style={{ padding: '4px 6px' }}>
                      <FactorSelect field="bf" value={a.bf} onChange={(f, v) => handleChange(a.id, f, v)} options={FACTOR_OPTIONS.bf} />
                    </td>
                    <td style={{ padding: '4px 6px' }}>
                      <FactorSelect field="pf" value={a.pf} onChange={(f, v) => handleChange(a.id, f, v)} options={FACTOR_OPTIONS.pf} />
                    </td>
                    <td style={{ padding: '4px 6px' }}>
                      <FactorSelect field="ef" value={String(a.ef)} onChange={(f, v) => handleChange(a.id, f, v)} options={FACTOR_OPTIONS.ef} />
                    </td>
                    <td style={{ padding: '6px 10px', fontFamily: 'var(--font-mono)', fontSize: 11, color: excluded ? 'var(--text-muted)' : 'var(--text-secondary)' }}>
                      {excluded ? '—' : te.toFixed(1)}
                    </td>
                    <td style={{ padding: '6px 10px', fontFamily: 'var(--font-mono)', fontSize: 11, color: excluded ? 'var(--text-muted)' : 'var(--terakota)', fontWeight: 600 }}>
                      {excluded ? '—' : fte.toFixed(5)}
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
                    <span className="fte-value">{totalFte.toFixed(5)}</span>
                  </td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <FactorReference />
      </div>
    </Layout>
  );
}

function FactorReference() {
  const factors = [
    { name: 'Cf — Clustering Factor', options: FACTOR_OPTIONS.cf },
    { name: 'Af — Automation Factor', options: FACTOR_OPTIONS.af },
    { name: 'Bf — Batching Factor', options: FACTOR_OPTIONS.bf },
    { name: 'Pf — Participation Factor', options: FACTOR_OPTIONS.pf },
    { name: 'Ef — Execution Flag', options: FACTOR_OPTIONS.ef },
  ];

  const tierColors = {
    bad: 'var(--tier-bad)', mid: 'var(--tier-mid)', good: 'var(--tier-good)',
    excluded: 'var(--tier-excluded)', neutral: 'var(--tier-neutral)',
  };

  return (
    <div style={{ marginTop: 32 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>
        Referensi Faktor
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
        {factors.map(f => (
          <div key={f.name} style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 8, padding: '12px 14px',
          }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>{f.name}</div>
            {f.options.map((o, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                <span style={{ color: tierColors[o.tier] || 'var(--text-secondary)', fontWeight: 600 }}>{o.label}</span>
                <span style={{ color: 'var(--text-muted)', maxWidth: 130, textAlign: 'right' }}>{o.desc}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
