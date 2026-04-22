import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Breadcrumb } from '../components/Breadcrumb';
import { Modal } from '../components/Modal';
import { FteBadge } from '../components/FteBadge';
import { getTim, getKedeputianList, getDirektorat, createProbis, updateProbis, deleteProbis, createSOP, deleteSOP, getSOPList } from '../lib/api';

export default function TimPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tim, setTim] = useState(null);
  const [direktorat, setDirektorat] = useState(null);
  const [kedeputian, setKedeputian] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedProbis, setExpandedProbis] = useState({});
  const [sopsByProbis, setSopsByProbis] = useState({});

  const [showProbisModal, setShowProbisModal] = useState(false);
  const [editProbis, setEditProbis] = useState(null);
  const [probisForm, setProbisForm] = useState({ kode: '', nama: '', urutan: 0 });
  const [probisLoading, setProbisLoading] = useState(false);

  const [showSopModal, setShowSopModal] = useState(false);
  const [sopForProbis, setSopForProbis] = useState(null);
  const [sopForm, setSopForm] = useState({ kode: '', nama: '', urutan: 0 });
  const [sopLoading, setSopLoading] = useState(false);

  const load = async () => {
    const timRes = await getTim(id);
    const t = timRes.data;
    setTim(t);
    const dirRes = await getDirektorat(t.direktorat);
    setDirektorat(dirRes.data);
    const kepRes = await getKedeputianList();
    setKedeputian(kepRes.data[0]);
  };

  const loadSOPs = async (probisId) => {
    const res = await getSOPList({ probis: probisId });
    setSopsByProbis(prev => ({ ...prev, [probisId]: res.data }));
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [id]);

  const toggleProbis = async (probisId) => {
    const next = !expandedProbis[probisId];
    setExpandedProbis(prev => ({ ...prev, [probisId]: next }));
    if (next && !sopsByProbis[probisId]) await loadSOPs(probisId);
  };

  const openCreateProbis = () => {
    setEditProbis(null);
    setProbisForm({ kode: '', nama: '', urutan: (tim?.probis_set?.length || 0) + 1 });
    setShowProbisModal(true);
  };

  const openEditProbis = (p) => {
    setEditProbis(p);
    setProbisForm({ kode: p.kode, nama: p.nama, urutan: p.urutan });
    setShowProbisModal(true);
  };

  const saveProbis = async () => {
    setProbisLoading(true);
    try {
      if (editProbis) {
        await updateProbis(editProbis.id, { ...probisForm, tim: id });
      } else {
        await createProbis({ ...probisForm, tim: id });
      }
      setShowProbisModal(false);
      await load();
    } finally {
      setProbisLoading(false);
    }
  };

  const handleDeleteProbis = async (p) => {
    if (!confirm(`Hapus Probis "${p.nama}"?`)) return;
    await deleteProbis(p.id);
    await load();
  };

  const openCreateSOP = (probis) => {
    setSopForProbis(probis);
    const count = sopsByProbis[probis.id]?.length || 0;
    setSopForm({ kode: '', nama: '', urutan: count + 1 });
    setShowSopModal(true);
  };

  const saveSOP = async () => {
    setSopLoading(true);
    try {
      await createSOP({ ...sopForm, probis: sopForProbis.id });
      setShowSopModal(false);
      await loadSOPs(sopForProbis.id);
      await load();
    } finally {
      setSopLoading(false);
    }
  };

  const handleDeleteSOP = async (sop, probisId) => {
    if (!confirm(`Hapus SOP "${sop.nama}"?`)) return;
    await deleteSOP(sop.id);
    await loadSOPs(probisId);
    await load();
  };

  if (loading) return <Layout><div style={{ padding: 32 }}><div className="skeleton" style={{ height: 400 }} /></div></Layout>;

  return (
    <Layout>
      <div className="page-content">
        <Breadcrumb items={[
          { label: kedeputian?.short_name || 'Kedeputian', href: '/' },
          { label: direktorat?.kode, href: `/direktorat/${direktorat?.id}` },
          { label: tim?.kode },
        ]} />

        <div className="page-header">
          <div>
            <div className="page-title">{tim?.nama}</div>
            <div style={{ marginTop: 6 }}>
              <FteBadge fte={tim?.total_fte || 0} showHeadcount />
            </div>
          </div>
          <button className="btn-primary" onClick={openCreateProbis}>+ Tambah Probis</button>
        </div>

        <div style={{
          background: 'var(--khatulistiwa-alpha)',
          border: '1px solid var(--khatulistiwa)',
          borderRadius: 8, padding: '10px 16px',
          fontSize: 12, color: 'var(--text-secondary)',
          marginBottom: 24,
        }}>
          Pembulatan hanya terjadi di level Tim. Nilai FTE di bawah (per SOP/Probis) adalah kontribusi mentah yang belum dibulatkan.
        </div>

        {!tim?.probis_set?.length ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <div className="empty-title">Belum ada Proses Bisnis</div>
            <div className="empty-desc">Tambahkan Proses Bisnis untuk mulai mengisi SOP dan aktivitas.</div>
            <button className="btn-primary" onClick={openCreateProbis}>+ Tambah Probis</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {tim.probis_set.map(probis => (
              <div key={probis.id} style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 10, overflow: 'hidden',
              }}>
                <div
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '12px 16px', cursor: 'pointer',
                    background: expandedProbis[probis.id] ? 'var(--bg-card-hover)' : 'transparent',
                  }}
                  onClick={() => toggleProbis(probis.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                      {expandedProbis[probis.id] ? '▼' : '▶'}
                    </span>
                    <span className="badge badge-amber">{probis.kode}</span>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{probis.nama}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className="fte-value" style={{ fontSize: 12 }}>{(probis.fte || 0).toFixed(4)} FTE</span>
                    <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
                      <button className="btn-icon" style={{ fontSize: 12 }} onClick={() => openEditProbis(probis)}>✎</button>
                      <button className="btn-danger" style={{ fontSize: 12 }} onClick={() => handleDeleteProbis(probis)}>✕</button>
                    </div>
                  </div>
                </div>

                {expandedProbis[probis.id] && (
                  <div style={{ borderTop: '1px solid var(--border-default)', padding: '8px 16px 12px' }}>
                    {sopsByProbis[probis.id]?.map(sop => (
                      <div key={sop.id} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '8px 12px', borderRadius: 6, marginBottom: 4,
                        background: 'var(--bg-input)',
                      }}>
                        <div>
                          <span className="badge badge-blue" style={{ marginRight: 8, fontSize: 10 }}>{sop.kode}</span>
                          <span style={{ fontSize: 13 }}>{sop.nama}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className="fte-value" style={{ fontSize: 11 }}>{(sop.fte || 0).toFixed(4)}</span>
                          <button
                            className="btn-primary"
                            style={{ fontSize: 11, padding: '4px 10px' }}
                            onClick={() => navigate(`/sop/${sop.id}`)}
                          >
                            Buka Editor
                          </button>
                          <button
                            className="btn-danger"
                            style={{ fontSize: 11 }}
                            onClick={() => handleDeleteSOP(sop, probis.id)}
                          >✕</button>
                        </div>
                      </div>
                    ))}

                    {!sopsByProbis[probis.id]?.length && (
                      <div style={{ padding: '12px 8px', fontSize: 12, color: 'var(--text-muted)' }}>
                        Belum ada SOP.
                      </div>
                    )}

                    <button
                      className="btn-secondary"
                      style={{ fontSize: 12, marginTop: 8 }}
                      onClick={() => openCreateSOP(probis)}
                    >
                      + Tambah SOP
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showProbisModal && (
        <Modal
          title={editProbis ? 'Edit Probis' : 'Tambah Proses Bisnis'}
          onClose={() => setShowProbisModal(false)}
          footer={
            <>
              <button className="btn-secondary" onClick={() => setShowProbisModal(false)}>Batal</button>
              <button className="btn-primary" onClick={saveProbis} disabled={probisLoading}>
                {probisLoading ? 'Menyimpan...' : 'Simpan'}
              </button>
            </>
          }
        >
          <FormField label="Kode Probis" value={probisForm.kode} onChange={v => setProbisForm(f => ({ ...f, kode: v }))} placeholder="cth. DKB.B.1" />
          <FormField label="Nama Proses Bisnis" value={probisForm.nama} onChange={v => setProbisForm(f => ({ ...f, nama: v }))} placeholder="Nama proses bisnis" />
          <FormField label="Urutan" value={probisForm.urutan} onChange={v => setProbisForm(f => ({ ...f, urutan: parseInt(v) || 0 }))} type="number" />
        </Modal>
      )}

      {showSopModal && (
        <Modal
          title="Tambah SOP"
          onClose={() => setShowSopModal(false)}
          footer={
            <>
              <button className="btn-secondary" onClick={() => setShowSopModal(false)}>Batal</button>
              <button className="btn-primary" onClick={saveSOP} disabled={sopLoading}>
                {sopLoading ? 'Menyimpan...' : 'Simpan'}
              </button>
            </>
          }
        >
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
            Probis: <strong style={{ color: 'var(--terakota)' }}>{sopForProbis?.kode}</strong>
          </div>
          <FormField label="Kode SOP" value={sopForm.kode} onChange={v => setSopForm(f => ({ ...f, kode: v }))} placeholder="cth. DKB.B.1.1" />
          <FormField label="Nama SOP" value={sopForm.nama} onChange={v => setSopForm(f => ({ ...f, nama: v }))} placeholder="Nama SOP" />
          <FormField label="Urutan" value={sopForm.urutan} onChange={v => setSopForm(f => ({ ...f, urutan: parseInt(v) || 0 }))} type="number" />
        </Modal>
      )}
    </Layout>
  );
}

function FormField({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 5 }}>
        {label}
      </label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={{ width: '100%' }} />
    </div>
  );
}
