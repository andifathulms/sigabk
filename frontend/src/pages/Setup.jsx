import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { Breadcrumb } from '../components/Breadcrumb';
import { Modal } from '../components/Modal';
import {
  getKedeputianList, getDirektoratList,
  createDirektorat, updateDirektorat, deleteDirektorat,
  getTimList, createTim, updateTim, deleteTim,
  getProbisList, createProbis, updateProbis, deleteProbis,
} from '../lib/api';

export default function Setup() {
  const [kedeputian, setKedeputian] = useState(null);
  const [direktorats, setDirektorats] = useState([]);
  const [selectedDir, setSelectedDir] = useState(null);
  const [tims, setTims] = useState([]);
  const [selectedTim, setSelectedTim] = useState(null);
  const [probis, setProbis] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  const loadDirektorats = async () => {
    const [kepRes, dirRes] = await Promise.all([getKedeputianList(), getDirektoratList()]);
    setKedeputian(kepRes.data[0]);
    setDirektorats(dirRes.data);
  };

  const loadTims = async (dirId) => {
    const res = await getTimList({ direktorat: dirId });
    setTims(res.data);
  };

  const loadProbis = async (timId) => {
    const res = await getProbisList({ tim: timId });
    setProbis(res.data);
  };

  useEffect(() => {
    loadDirektorats().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedDir) {
      loadTims(selectedDir.id);
      setSelectedTim(null);
      setProbis([]);
    }
  }, [selectedDir]);

  useEffect(() => {
    if (selectedTim) loadProbis(selectedTim.id);
  }, [selectedTim]);

  const openModal = (type, entity = null) => {
    setModal({ type, entity });
    if (type === 'direktorat') setForm(entity ? { kode: entity.kode, nama: entity.nama, urutan: entity.urutan } : { kode: '', nama: '', urutan: direktorats.length + 1 });
    if (type === 'tim') setForm(entity ? { kode: entity.kode, nama: entity.nama, urutan: entity.urutan } : { kode: '', nama: '', urutan: tims.length + 1 });
    if (type === 'probis') setForm(entity ? { kode: entity.kode, nama: entity.nama, urutan: entity.urutan } : { kode: '', nama: '', urutan: probis.length + 1 });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { type, entity } = modal;
      if (type === 'direktorat') {
        const payload = { ...form, kedeputian: kedeputian.id };
        entity ? await updateDirektorat(entity.id, payload) : await createDirektorat(payload);
        await loadDirektorats();
      } else if (type === 'tim') {
        const payload = { ...form, direktorat: selectedDir.id };
        entity ? await updateTim(entity.id, payload) : await createTim(payload);
        await loadTims(selectedDir.id);
      } else if (type === 'probis') {
        const payload = { ...form, tim: selectedTim.id };
        entity ? await updateProbis(entity.id, payload) : await createProbis(payload);
        await loadProbis(selectedTim.id);
      }
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (type, entity) => {
    if (!confirm(`Hapus "${entity.nama}"?`)) return;
    if (type === 'direktorat') { await deleteDirektorat(entity.id); await loadDirektorats(); if (selectedDir?.id === entity.id) { setSelectedDir(null); setTims([]); } }
    if (type === 'tim') { await deleteTim(entity.id); await loadTims(selectedDir.id); if (selectedTim?.id === entity.id) { setSelectedTim(null); setProbis([]); } }
    if (type === 'probis') { await deleteProbis(entity.id); await loadProbis(selectedTim.id); }
  };

  if (loading) return <Layout><div style={{ padding: 32 }}><div className="skeleton" style={{ height: 400 }} /></div></Layout>;

  return (
    <Layout>
      <div className="page-content">
        <Breadcrumb items={[{ label: 'Dashboard', href: '/' }, { label: 'Struktur Organisasi' }]} />
        <div className="page-header">
          <div>
            <div className="page-title">Struktur Organisasi</div>
            <div className="page-subtitle">Kelola hierarki Direktorat, Tim, dan Proses Bisnis</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
          <Column
            title="Direktorat"
            items={direktorats}
            selected={selectedDir}
            onSelect={setSelectedDir}
            onAdd={() => openModal('direktorat')}
            onEdit={e => openModal('direktorat', e)}
            onDelete={e => handleDelete('direktorat', e)}
            renderBadge={d => <span className="badge badge-blue">{d.kode}</span>}
          />
          <Column
            title="Tim"
            items={selectedDir ? tims : []}
            selected={selectedTim}
            onSelect={setSelectedTim}
            onAdd={() => selectedDir && openModal('tim')}
            onEdit={e => openModal('tim', e)}
            onDelete={e => handleDelete('tim', e)}
            renderBadge={d => <span className="badge badge-green">{d.kode}</span>}
            disabled={!selectedDir}
            disabledMsg="Pilih Direktorat"
          />
          <Column
            title="Proses Bisnis"
            items={selectedTim ? probis : []}
            selected={null}
            onSelect={() => {}}
            onAdd={() => selectedTim && openModal('probis')}
            onEdit={e => openModal('probis', e)}
            onDelete={e => handleDelete('probis', e)}
            renderBadge={d => <span className="badge badge-amber">{d.kode}</span>}
            disabled={!selectedTim}
            disabledMsg="Pilih Tim"
          />
        </div>
      </div>

      {modal && (
        <Modal
          title={`${modal.entity ? 'Edit' : 'Tambah'} ${modal.type === 'direktorat' ? 'Direktorat' : modal.type === 'tim' ? 'Tim' : 'Proses Bisnis'}`}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn-secondary" onClick={() => setModal(null)}>Batal</button>
              <button className="btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </>
          }
        >
          <FormField label="Kode" value={form.kode || ''} onChange={v => setForm(f => ({ ...f, kode: v }))} placeholder="Kode singkat" />
          <FormField label="Nama" value={form.nama || ''} onChange={v => setForm(f => ({ ...f, nama: v }))} placeholder="Nama lengkap" />
          <FormField label="Urutan" value={form.urutan || 0} onChange={v => setForm(f => ({ ...f, urutan: parseInt(v) || 0 }))} type="number" />
        </Modal>
      )}
    </Layout>
  );
}

function Column({ title, items, selected, onSelect, onAdd, onEdit, onDelete, renderBadge, disabled, disabledMsg }) {
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 10, overflow: 'hidden' }}>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontWeight: 700, fontSize: 13 }}>{title}</span>
        <button className="btn-primary" style={{ fontSize: 11, padding: '4px 10px' }} onClick={onAdd} disabled={disabled}>+ Tambah</button>
      </div>
      <div style={{ padding: 8, minHeight: 200 }}>
        {disabled ? (
          <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>{disabledMsg}</div>
        ) : items.length === 0 ? (
          <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>Belum ada data</div>
        ) : items.map(item => (
          <div
            key={item.id}
            onClick={() => onSelect(item)}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '8px 10px', borderRadius: 6, marginBottom: 4, cursor: 'pointer',
              background: selected?.id === item.id ? 'var(--jagawana-alpha)' : 'transparent',
              border: selected?.id === item.id ? '1px solid var(--jagawana)' : '1px solid transparent',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
              {renderBadge && renderBadge(item)}
              <span style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.nama}</span>
            </div>
            <div style={{ display: 'flex', gap: 2, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
              <button className="btn-icon" style={{ fontSize: 11, padding: '2px 6px' }} onClick={() => onEdit(item)}>✎</button>
              <button className="btn-danger" style={{ fontSize: 11, padding: '2px 6px' }} onClick={() => onDelete(item)}>✕</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FormField({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 5 }}>{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={{ width: '100%' }} />
    </div>
  );
}
