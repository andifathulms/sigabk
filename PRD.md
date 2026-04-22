# Product Requirements Document
# SIGABK — Sistem Informasi dan Analisis Beban Kerja Berbasis Koreksi Kontekstual

**Version:** 1.0  
**Date:** 2025  
**Owner:** Deputi Transformasi Hijau dan Digital — Otorita Ibu Kota Nusantara  
**Stack:** Django 5 + DRF · React 18 + Vite · PostgreSQL · Docker

---

## 1. Overview

SIGABK adalah aplikasi web internal untuk menghitung kebutuhan SDM (Sumber Daya Manusia) menggunakan metodologi **ABK-KK (Analisis Beban Kerja Berbasis Koreksi Kontekstual)**. Metodologi ini memperbaiki perhitungan ABK konvensional dengan menambahkan 5 faktor koreksi yang mencerminkan kondisi kerja digital modern.

### Core Formula

```
FTE per Tim = Σ [ V × T_SOP × Cf × Af × Bf × Pf × Ef ] / JKE

Dimana:
  V     = Volume/frekuensi tahunan (kali/tahun) — dari kolom Beban Kerja SOP
  T_SOP = Waktu penyelesaian per aktivitas (menit) — dari kolom Waktu Penyelesaian SOP
  Cf    = Clustering Factor (0.4 / 0.7 / 1.0)
  Af    = Automation Factor (0.1 / 0.5 / 1.0)
  Bf    = Batching Factor   (0.2 / 0.6 / 1.0)
  Pf    = Participation Factor (0.0 / 0.2 / 0.5 / 1.0)
  Ef    = Execution Flag (0 atau 1)
  JKE   = 79200 menit/tahun (konstanta, tidak berubah)
```

### Aggregation Rule (CRITICAL)
- **FTE dihitung per aktivitas** → dijumlah per SOP → dijumlah per Tim
- **Pembulatan (round up) HANYA terjadi di level Tim** — tidak per SOP, tidak per Probis
- Satu Tim = satu angka headcount final

---

## 2. Data Hierarchy

```
Kedeputian (1)
└── Direktorat (many)
    └── Tim (many) ← unit terkecil untuk pembulatan FTE
        └── Proses Bisnis / Probis (many)
            └── SOP (many)
                └── Aktivitas (many) ← baris di tabel ABK
```

### Rules:
- Satu Kedeputian adalah root, tidak bisa dihapus
- Direktorat memiliki kode singkat (DKA, DKB, DKC, dll.)
- Tim memiliki kode hierarkis (DKB.A, DKB.B, dst.)
- Probis memiliki kode hierarkis (DKB.B.1, DKB.B.2, dst.)
- SOP memiliki kode hierarkis (DKB.B.2.1, dst.)
- Aktivitas adalah baris dalam tabel ABK milik sebuah SOP

---

## 3. Factor Definitions

### Cf — Clustering Factor
| Label | Value | Kriteria |
|---|---|---|
| Standalone | 1.0 | Tidak terkait langkah sebelum/sesudah; memerlukan fokus unik |
| Linked | 0.7 | Bagian dari alur tapi ganti tools/layar/mode berpikir |
| Integrated | 0.4 | Sub-step dalam tools/screen yang sama dengan aktivitas sebelumnya |

### Af — Automation Factor
| Label | Value | Kriteria |
|---|---|---|
| Manual | 1.0 | Fisik, paper-based, manual typing tanpa sistem digital |
| System-Assisted | 0.5 | Menggunakan tools digital tapi perlu input manual substansial |
| Highly Automated | 0.1 | Dieksekusi oleh script/API/sistem otomatis; manusia hanya monitoring |

### Bf — Batching Factor
| Label | Value | Kriteria |
|---|---|---|
| Real-Time | 1.0 | Harus dikerjakan segera saat tiba, tidak bisa ditunda |
| Scheduled | 0.6 | Dikumpulkan dan dikerjakan dalam 2–3 slot waktu per hari |
| Bulk | 0.2 | Volume tinggi diproses sekaligus dalam satu batch periodik |

### Pf — Participation Factor
| Label | Value | Kriteria |
|---|---|---|
| Primary | 1.0 | Pelaksana utama, full ownership atas aktivitas |
| Joint | 0.5 | Dikerjakan bersama unit lain secara setara |
| Approver | 0.2 | Hanya review atau memberikan persetujuan/tanda tangan |
| Conditional | 0.5 | Terjadi hanya pada kondisi tertentu (default 50% probability) |
| External | 0.0 | Sepenuhnya dikerjakan unit lain, exclude dari perhitungan |

### Ef — Execution Flag
| Label | Value | Kriteria |
|---|---|---|
| Internal | 1 | Dikerjakan unit ini, hitung penuh |
| External | 0 | Dikerjakan unit lain, EXCLUDE |
| Parallel-Max | 1 | Aktivitas paralel — ini yang durasi terpanjang, hitung |
| Parallel-Sub | 0 | Aktivitas paralel — ini yang lebih pendek, EXCLUDE |

---

## 4. Pages & Features

### 4.1 Authentication
- Login page dengan username + password
- Django's built-in auth, session-based
- Semua halaman wajib login
- Tidak perlu registrasi publik — user dibuat via Django admin

### 4.2 Dashboard (Home)
**Route:** `/`

Menampilkan:
- Header: nama Kedeputian
- 3 summary cards: Total FTE seluruh Kedeputian, Total Headcount (ceiling FTE), Total SOP
- Tabel breakdown per Direktorat: nama, jumlah Tim, jumlah SOP, total FTE, headcount
- Klik baris Direktorat → navigasi ke halaman Direktorat

### 4.3 Halaman Direktorat
**Route:** `/direktorat/<id>/`

Menampilkan:
- Breadcrumb: Kedeputian → Direktorat
- Summary: total FTE direktorat, headcount, jumlah Tim
- List card per Tim: kode, nama, total FTE, headcount, jumlah Probis
- Tombol "+ Tambah Tim" → modal form (kode, nama)
- Klik card Tim → navigasi ke halaman Tim

### 4.4 Halaman Tim
**Route:** `/tim/<id>/`

Menampilkan:
- Breadcrumb: Kedeputian → Direktorat → Tim
- Summary card: kode Tim, nama, **Total FTE (sum semua aktivitas aktif)**, **Headcount = ceil(Total FTE)**
- Info callout: "Pembulatan hanya terjadi di level ini. Nilai FTE di bawah (per SOP/Probis) adalah kontribusi mentah."
- Accordion/list per Proses Bisnis:
  - Header: kode probis, nama, total FTE kontribusi (raw, tidak dibulatkan)
  - Isi: list SOP dengan kode, nama, FTE kontribusi, tombol "Buka Editor"
  - Tombol "+ Tambah SOP" per Probis
- Tombol "+ Tambah Probis"

### 4.5 Halaman Editor SOP
**Route:** `/sop/<id>/`

Ini adalah halaman utama aplikasi. Menampilkan:

**Header area:**
- Breadcrumb lengkap
- Nama SOP, kode SOP
- FTE kontribusi SOP ini (raw, tidak dibulatkan)
- Tombol "+ Tambah Aktivitas"

**Tabel Aktivitas** (satu baris = satu aktivitas):

| Kolom | Tipe | Keterangan |
|---|---|---|
| No. | auto | Nomor urut |
| Kegiatan | text input | Nama aktivitas |
| Output | text input | Output aktivitas |
| T_SOP (menit) | number input | Waktu penyelesaian dari SOP |
| V | number input | Volume/beban kerja per tahun |
| Cf | dropdown | Standalone(1.0) / Linked(0.7) / Integrated(0.4) |
| Af | dropdown | Manual(1.0) / System-Assisted(0.5) / Highly Automated(0.1) |
| Bf | dropdown | Real-Time(1.0) / Scheduled(0.6) / Bulk(0.2) |
| Pf | dropdown | Primary(1.0) / Joint(0.5) / Approver(0.2) / Conditional(0.5) / External(0.0) |
| Ef | dropdown | Internal(1) / External(0) / Parallel-Max(1) / Parallel-Sub(0) |
| Te (menit) | calculated | T_SOP × V × Cf × Af × Bf × Pf × Ef |
| FTE | calculated | Te / 79200 |
| Aksi | button | Hapus baris |

- Baris dengan Ef=0 (External atau Parallel-Sub) ditampilkan dengan background berbeda dan kolom Te/FTE menampilkan "—"
- Footer tabel: Total Te, Total FTE (sum semua baris)
- **Auto-save**: setiap perubahan langsung tersimpan ke backend (debounce 500ms)

**Panel Referensi Faktor** di bawah tabel:
- 5 kotak kecil menampilkan semua nilai Cf/Af/Bf/Pf/Ef beserta deskripsinya sebagai quick reference

### 4.6 Halaman Struktur (Setup)
**Route:** `/setup/`

Untuk mengelola hierarki organisasi:
- CRUD Direktorat (kode, nama lengkap)
- CRUD Tim per Direktorat
- CRUD Probis per Tim
- Tidak termasuk SOP — SOP dikelola dari halaman Tim

### 4.7 Sidebar Navigation
Sidebar kiri persisten di semua halaman:
- Logo/nama aplikasi: "SIGABK"
- Link: Dashboard, Struktur
- Tree view hierarki: Direktorat → Tim (dapat di-expand)
- Di setiap item Tim: tampilkan FTE total secara live
- Responsive: collapsible di layar kecil

---

## 5. API Endpoints (Django REST Framework)

### Auth
```
POST /api/auth/login/
POST /api/auth/logout/
GET  /api/auth/me/
```

### Kedeputian
```
GET  /api/kedeputian/          # list (hanya 1)
GET  /api/kedeputian/<id>/     # detail dengan FTE aggregate
```

### Direktorat
```
GET    /api/direktorat/
POST   /api/direktorat/
GET    /api/direktorat/<id>/
PUT    /api/direktorat/<id>/
DELETE /api/direktorat/<id>/
GET    /api/direktorat/<id>/stats/   # FTE, headcount, summary
```

### Tim
```
GET    /api/tim/
POST   /api/tim/
GET    /api/tim/<id>/
PUT    /api/tim/<id>/
DELETE /api/tim/<id>/
GET    /api/tim/<id>/stats/          # total FTE, headcount = ceil(FTE)
```

### Probis
```
GET    /api/probis/
POST   /api/probis/
GET    /api/probis/<id>/
PUT    /api/probis/<id>/
DELETE /api/probis/<id>/
```

### SOP
```
GET    /api/sop/
POST   /api/sop/
GET    /api/sop/<id>/
PUT    /api/sop/<id>/
DELETE /api/sop/<id>/
GET    /api/sop/<id>/stats/          # FTE kontribusi SOP ini
```

### Aktivitas
```
GET    /api/aktivitas/?sop=<id>      # list by SOP
POST   /api/aktivitas/
GET    /api/aktivitas/<id>/
PATCH  /api/aktivitas/<id>/          # untuk auto-save per field
DELETE /api/aktivitas/<id>/
POST   /api/aktivitas/bulk-update/   # update multiple sekaligus
```

### Stats (aggregate)
```
GET /api/stats/summary/    # grand total seluruh kedeputian
```

---

## 6. Data Models

### Kedeputian
```python
- id: UUID (PK)
- nama: CharField
- short_name: CharField
- created_at, updated_at
```

### Direktorat
```python
- id: UUID (PK)
- kedeputian: FK(Kedeputian)
- kode: CharField (e.g., "DKA")
- nama: CharField
- urutan: IntegerField (untuk ordering)
- created_at, updated_at
```

### Tim
```python
- id: UUID (PK)
- direktorat: FK(Direktorat)
- kode: CharField (e.g., "DKB.A")
- nama: CharField
- urutan: IntegerField
- created_at, updated_at

# Property (computed):
- total_fte: sum of all aktivitas Te / JKE
- headcount: ceil(total_fte)
```

### Probis
```python
- id: UUID (PK)
- tim: FK(Tim)
- kode: CharField (e.g., "DKB.B.2")
- nama: CharField
- urutan: IntegerField
- created_at, updated_at
```

### SOP
```python
- id: UUID (PK)
- probis: FK(Probis)
- kode: CharField (e.g., "DKB.B.2.1")
- nama: CharField
- urutan: IntegerField
- created_at, updated_at
```

### Aktivitas
```python
- id: UUID (PK)
- sop: FK(SOP)
- urutan: IntegerField
- kegiatan: CharField
- output: CharField (nullable)
- t_sop: DecimalField(max_digits=8, decimal_places=2)  # menit
- v: DecimalField(max_digits=8, decimal_places=2)       # volume/tahun

# Factor fields — store as float, validated against allowed values:
- cf: DecimalField choices=[0.4, 0.7, 1.0]
- af: DecimalField choices=[0.1, 0.5, 1.0]
- bf: DecimalField choices=[0.2, 0.6, 1.0]
- pf: DecimalField choices=[0.0, 0.2, 0.5, 1.0]
- ef: IntegerField choices=[0, 1]

# Computed properties (NOT stored — always calculated):
- te: t_sop * v * cf * af * bf * pf * ef
- fte: te / 79200

- created_at, updated_at
```

**IMPORTANT:** `te` dan `fte` **tidak disimpan di database**. Selalu dihitung on-the-fly di serializer dan di frontend. Ini memastikan tidak ada data stale.

---

## 7. Calculation Logic

### Backend (Python)
```python
JKE = 79200  # menit per tahun — KONSTANTA, tidak boleh dikonfigurasi

def calculate_te(aktivitas):
    return (
        aktivitas.t_sop *
        aktivitas.v *
        float(aktivitas.cf) *
        float(aktivitas.af) *
        float(aktivitas.bf) *
        float(aktivitas.pf) *
        aktivitas.ef
    )

def calculate_fte(aktivitas):
    return calculate_te(aktivitas) / JKE

def calculate_tim_fte(tim):
    total_te = sum(
        calculate_te(a)
        for probis in tim.probis_set.all()
        for sop in probis.sop_set.all()
        for a in sop.aktivitas_set.all()
    )
    return total_te / JKE

def calculate_tim_headcount(tim):
    import math
    return math.ceil(calculate_tim_fte(tim))
```

### Frontend (JavaScript)
```javascript
const JKE = 79200;

const calcTe = (a) =>
  a.t_sop * a.v * a.cf * a.af * a.bf * a.pf * a.ef;

const calcFte = (activities) =>
  activities.reduce((sum, a) => sum + calcTe(a), 0) / JKE;

const calcHeadcount = (activities) =>
  Math.ceil(calcFte(activities));
```

---

## 8. Color Palette (Nusantara Brand)

Aplikasi menggunakan palet warna resmi Nusantara IKN:

```css
:root {
  /* Primary */
  --color-jagawana: #428A40;      /* Nusantara Jagawana — hijau, primary action */
  --color-khatulistiwa: #185088;  /* Nusantara Khatulistiwa — biru, links & info */
  --color-saka: #EE2F24;          /* Nusantara Saka — merah, error & destructive */

  /* Neutral */
  --color-buana-dark: #242421;    /* Nusantara Buana (dark) — background utama */
  --color-buana-light: #FBF9D5;   /* Nusantara Buana (light) — background card */
  --color-terakota: #DBAF6C;      /* Nusantara Terakota — accent & highlight */
  --color-pertiwi: #FBF9D5;       /* Nusantara Pertiwi — surface/paper */

  /* Derived (gunakan opacity dari warna di atas) */
  --color-jagawana-light: #428A4020;
  --color-khatulistiwa-light: #18508820;
  --color-saka-light: #EE2F2420;
  --color-terakota-light: #DBAF6C20;

  /* Text */
  --text-on-dark: #FBF9D5;        /* teks di atas background gelap */
  --text-on-light: #242421;       /* teks di atas background terang */
  --text-muted: #DBAF6C;          /* teks sekunder/muted */
}
```

### Color Usage Rules:
- **Background utama app**: `#242421` (Buana dark)
- **Sidebar**: sedikit lebih terang dari background, misal `#2d2c28`
- **Card/surface**: `#2d2c28` atau `#FBF9D5` dengan opacity rendah
- **Primary button / CTA**: `#428A40` (Jagawana)
- **Links / Info badges**: `#185088` (Khatulistiwa)
- **Error / Delete**: `#EE2F24` (Saka)
- **Accent / Highlight / FTE value**: `#DBAF6C` (Terakota)
- **Teks utama di dark bg**: `#FBF9D5`
- **Border**: `rgba(219, 175, 108, 0.2)` (Terakota dengan opacity)

### Factor Dropdown Colors:
- **Value 1.0 / Ef=0 (bad/excluded)**: `#EE2F24` (Saka)
- **Value 0.5–0.7 (medium)**: `#DBAF6C` (Terakota)
- **Value 0.1–0.4 / Ef=1 (good/efficient)**: `#428A40` (Jagawana)

---

## 9. UI/UX Details

### Typography
- Font: **"Plus Jakarta Sans"** (Google Fonts) untuk semua teks
- Monospace untuk nilai numerik (FTE, Te): **"JetBrains Mono"** atau **"IBM Plex Mono"**

### Layout
- Dark theme sepenuhnya (background `#242421`)
- Sidebar lebar 260px, fixed kiri
- Content area: full width, scrollable
- Max-width content: tidak ada max-width — full fluid

### SOP Editor Table
- Table dengan horizontal scroll untuk layar kecil
- Baris dengan Ef=0 (excluded): background `rgba(238, 47, 36, 0.08)`, teks redup
- Dropdowns color-coded sesuai nilai (merah/kuning/hijau)
- Auto-save indicator di pojok kanan atas: "Tersimpan ✓" atau "Menyimpan..."
- Setiap baris bisa direorder dengan drag (nice to have, bisa ditunda)

### Loading States
- Skeleton loader untuk list views
- Inline spinner untuk auto-save
- Toast notification untuk error/success

### Empty States
- Setiap level hierarchy yang kosong menampilkan ilustrasi sederhana + CTA button

---

## 10. Non-Functional Requirements

### Performance
- API response < 200ms untuk single resource
- FTE aggregate untuk Tim dengan 50 SOP × 10 aktivitas harus selesai < 500ms
- Frontend renders tabel 100 baris tanpa lag

### Data
- PostgreSQL sebagai database
- Semua UUID untuk primary key
- Soft delete tidak diperlukan — hard delete saja
- No file upload fitur

### Deployment
- Docker Compose: services `web` (Django), `db` (PostgreSQL), `frontend` (React/Nginx)
- Environment variables via `.env` file
- Static files Django: served via Nginx
- Django port: 8000 (internal), Nginx port: 80 (exposed)

### Security
- CSRF protection aktif
- Session authentication
- CORS: hanya allow dari domain yang sama (Nginx proxy)
- Tidak ada public API

---

## 11. Out of Scope (V1)

- Upload/import SOP dari file (Excel, PDF)
- Export ke PDF/Excel (dapat ditambahkan di V2)
- Multi-kedeputian
- Role-based permission (semua user authenticated = full access)
- Riwayat perubahan / audit trail
- Komparasi metode lama vs baru
- Mobile app

---

## 12. Directory Structure

```
sigabk/
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── manage.py
│   ├── config/
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── wsgi.py
│   └── apps/
│       ├── core/          # Kedeputian, Direktorat, Tim, Probis models
│       ├── sop/           # SOP, Aktivitas models
│       └── api/           # DRF serializers, views, urls
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── styles/
        │   └── globals.css     # CSS variables, reset
        ├── components/
        │   ├── Sidebar.jsx
        │   ├── Breadcrumb.jsx
        │   ├── FteBadge.jsx
        │   ├── FactorSelect.jsx
        │   └── Toast.jsx
        ├── pages/
        │   ├── Dashboard.jsx
        │   ├── Direktorat.jsx
        │   ├── Tim.jsx
        │   ├── SopEditor.jsx
        │   └── Setup.jsx
        ├── hooks/
        │   ├── useAutoSave.js
        │   └── useStats.js
        └── lib/
            ├── api.js          # axios instance + all API calls
            └── calc.js         # JKE konstanta + semua fungsi kalkulasi
```
