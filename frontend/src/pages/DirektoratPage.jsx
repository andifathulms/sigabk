import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Breadcrumb } from '../components/Breadcrumb';
import { Modal } from '../components/Modal';
import { getDirektorat, createTim, updateTim, deleteTim, getKedeputianList } from '../lib/api';

export default function DirektoratPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [direktorat, setDirektorat] = useState(null);
  const [kedeputian, setKedeputian] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editTim, setEditTim] = useState(null);
  const [form, setForm] = useState({ kode: '', nama: '', urutan: 0 });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [dirRes, kepRes] = await Promise.all([getDirektorat(id), getKedeputianList()]);
    setDirektorat(dirRes.data);
    setKedeputian(kepRes.data[0] || null);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [id]);

  const openCreate = () => {
    setEditTim(null);
    setForm({ kode: '', nama: '', urutan: (direktorat?.tims?.length || 0) + 1 });
    setShowModal(true);
  };

  const openEdit = (tim) => {
    setEditTim(tim);
    setForm({ kode: tim.kode, nama: tim.nama, urutan: tim.urutan });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editTim) {
        await updateTim(editTim.id, { ...form, direktorat: id });
      } else {
        await createTim({ ...form, direktorat: id });
      }
      setShowModal(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tim) => {
    if (!confirm(`Hapus Tim "${tim.nama}"? Semua data Probis, SOP, dan Aktivitas di dalamnya akan ikut terhapus.`)) return;
    await deleteTim(tim.id);
    await load();
  };

  if (loading) return <Layout><div style={{ padding: 32 }}><div className="skeleton" style={{ height: 400 }} /></div></Layout>;

  return (
    <Layout>
      <div className="page-content">
        <Breadcrumb items={[
          { label: kedeputian?.short_name || 'Kedeputian', href: '/' },
          { label: direktorat?.kode || '...' },
        ]} />

        <div className="page-header">
          <div>
            <div className="page-title">{direktorat?.nama}</div>
            <div className="page-subtitle">
              <span className="badge badge-blue" style={{ marginRight: 8 }}>{direktorat?.kode}</span>
              {direktorat?.tim_count} Tim · {direktorat?.sop_count} SOP
            </div>
          </div>
          <button className="btn-primary" onClick={openCreate}>+ Tambah Tim</button>
        </div>

        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', maxWidth: 500, marginBottom: 24 }}>
          <div className="stat-card">
            <div className="stat-label">Total FTE</div>
            <div className="stat-value" style={{ fontSize: 20, color: 'var(--terakota)' }}>
              {(direktorat?.total_fte || 0).toFixed(2)}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Headcount</div>
            <div className="stat-value">{direktorat?.headcount || 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Tim</div>
            <div className="stat-value" style={{ color: 'var(--khatulistiwa)' }}>{direktorat?.tim_count || 0}</div>
          </div>
        </div>

        {!direktorat?.tims?.length ? (
          <div className="empty-state">
            <div className="empty-icon">👥</div>
            <div className="empty-title">Belum ada Tim</div>
            <div className="empty-desc">Tambahkan Tim untuk mulai mengelola SOP dan aktivitas.</div>
            <button className="btn-primary" onClick={openCreate}>+ Tambah Tim</button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
            {direktorat.tims.map(tim => (
              <div
                key={tim.id}
                className="card"
                style={{ cursor: 'pointer' }}
                onClick={() => navigate(`/tim/${tim.id}`)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <span className="badge badge-green">{tim.kode}</span>
                  <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
                    <button className="btn-icon" style={{ fontSize: 12 }} onClick={() => openEdit(tim)}>✎</button>
                    <button className="btn-danger" style={{ fontSize: 12 }} onClick={() => handleDelete(tim)}>✕</button>
                  </div>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 8, color: 'var(--text-primary)' }}>
                  {tim.nama}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span className="fte-value">{(tim.total_fte || 0).toFixed(4)}</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="headcount-value" style={{ fontSize: 18 }}>{tim.headcount || 0}</span>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{tim.probis_count} probis · {tim.sop_count} SOP</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <Modal
          title={editTim ? 'Edit Tim' : 'Tambah Tim'}
          onClose={() => setShowModal(false)}
          footer={
            <>
              <button className="btn-secondary" onClick={() => setShowModal(false)}>Batal</button>
              <button className="btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </>
          }
        >
          <FormField label="Kode Tim" value={form.kode} onChange={v => setForm(f => ({ ...f, kode: v }))} placeholder="cth. DKB.A" />
          <FormField label="Nama Tim" value={form.nama} onChange={v => setForm(f => ({ ...f, nama: v }))} placeholder="Nama lengkap tim" />
          <FormField label="Urutan" value={form.urutan} onChange={v => setForm(f => ({ ...f, urutan: parseInt(v) || 0 }))} type="number" />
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
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{ width: '100%' }}
      />
    </div>
  );
}
