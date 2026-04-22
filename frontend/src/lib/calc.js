export const JKE = 79200;

export const FACTOR_OPTIONS = {
  cf: [
    { value: '1.0', label: 'Standalone', desc: 'Tidak terkait langkah sebelum/sesudah', tier: 'bad' },
    { value: '0.7', label: 'Linked', desc: 'Terkait tapi ganti tools/layar', tier: 'mid' },
    { value: '0.4', label: 'Integrated', desc: 'Sub-step dalam tools/screen yang sama', tier: 'good' },
  ],
  af: [
    { value: '1.0', label: 'Manual', desc: 'Fisik, paper-based, manual typing', tier: 'bad' },
    { value: '0.5', label: 'System-Assisted', desc: 'Digital tapi perlu input manual', tier: 'mid' },
    { value: '0.1', label: 'Highly Automated', desc: 'Script/API/automated trigger', tier: 'good' },
  ],
  bf: [
    { value: '1.0', label: 'Real-Time', desc: 'Harus dikerjakan segera saat tiba', tier: 'bad' },
    { value: '0.6', label: 'Scheduled', desc: 'Dikerjakan dalam slot waktu terjadwal', tier: 'mid' },
    { value: '0.2', label: 'Bulk', desc: 'Diproses massal dalam satu batch', tier: 'good' },
  ],
  pf: [
    { value: '1.0', label: 'Primary (1.0)', desc: 'Pelaksana utama, full ownership', tier: 'neutral' },
    { value: '0.5', label: 'Joint (0.5)', desc: 'Kolaborasi setara dengan unit lain', tier: 'mid' },
    { value: '0.2', label: 'Approver (0.2)', desc: 'Hanya review/tanda tangan', tier: 'good' },
    { value: '0.5', label: 'Conditional (0.5)', desc: 'Terjadi hanya pada kondisi tertentu', tier: 'mid' },
    { value: '0.0', label: 'External (0.0)', desc: 'Unit lain, EXCLUDE', tier: 'excluded' },
  ],
  ef: [
    { value: '1', label: 'Internal (1)', desc: 'Dikerjakan unit ini', tier: 'good' },
    { value: '0', label: 'External (0)', desc: 'Unit lain, EXCLUDE', tier: 'excluded' },
    { value: '1', label: 'Parallel-Max (1)', desc: 'Paralel — durasi terpanjang', tier: 'mid' },
    { value: '0', label: 'Parallel-Sub (0)', desc: 'Paralel — durasi lebih pendek, EXCLUDE', tier: 'excluded' },
  ],
};

export const calcTe = (aktivitas) => {
  const { t_sop, v, cf, af, bf, pf, ef } = aktivitas;
  return (
    parseFloat(t_sop) * parseFloat(v) *
    parseFloat(cf) * parseFloat(af) *
    parseFloat(bf) * parseFloat(pf) * parseInt(ef)
  );
};

export const calcFteFromActivities = (activities) => {
  const totalTe = activities.reduce((sum, a) => sum + calcTe(a), 0);
  return totalTe / JKE;
};

export const calcHeadcount = (fte) => Math.ceil(fte);

export const isExcluded = (aktivitas) =>
  parseInt(aktivitas.ef) === 0;
