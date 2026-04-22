# CLAUDE.md — SIGABK
# Sistem Informasi Analisis Beban Kerja — Koreksi Kontekstual

This file tells Claude Code everything it needs to build, run, and extend this project. Read the entire file before writing any code.

---

## What This App Does

SIGABK is an internal web app for calculating government workforce needs (kebutuhan SDM) using the ABK-KK methodology. It replaces an Excel-based process that produced inflated headcount numbers.

The core idea: instead of rounding each SOP's FTE up to 1 person, we sum all raw FTE values across all SOPs for a Team, then round once. Five correction factors (Cf, Af, Bf, Pf, Ef) adjust each activity's time based on context (automation level, parallelism, external actors, etc.).

**The single most important rule:** `math.ceil()` only happens at the Tim (Team) level. Never per SOP, never per Probis.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Django 5.x + Django REST Framework |
| Frontend | React 18 + Vite 5 |
| Database | PostgreSQL 16 |
| Container | Docker + Docker Compose |
| Styling | Plain CSS with CSS variables (no Tailwind, no CSS-in-JS) |
| HTTP Client | Axios |
| Routing | React Router v6 |
| State | React useState + useContext (no Redux) |

---

## Project Structure

```
sigabk/
├── docker-compose.yml
├── .env.example
├── .env                    ← create from .env.example, never commit
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── manage.py
│   ├── config/
│   │   ├── __init__.py
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── wsgi.py
│   └── apps/
│       ├── core/
│       │   ├── models.py       # Kedeputian, Direktorat, Tim, Probis
│       │   ├── serializers.py
│       │   ├── views.py
│       │   ├── urls.py
│       │   └── admin.py
│       └── sop/
│           ├── models.py       # SOP, Aktivitas
│           ├── serializers.py
│           ├── views.py
│           ├── urls.py
│           └── admin.py
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── styles/
        │   └── globals.css
        ├── components/
        │   ├── Layout.jsx       # sidebar + content wrapper
        │   ├── Sidebar.jsx
        │   ├── Breadcrumb.jsx
        │   ├── FteBadge.jsx
        │   ├── FactorSelect.jsx
        │   ├── Toast.jsx
        │   └── Modal.jsx
        ├── pages/
        │   ├── Login.jsx
        │   ├── Dashboard.jsx
        │   ├── DirektoratPage.jsx
        │   ├── TimPage.jsx
        │   ├── SopEditor.jsx
        │   └── Setup.jsx
        ├── hooks/
        │   ├── useAutoSave.js
        │   └── useToast.js
        ├── context/
        │   └── AuthContext.jsx
        └── lib/
            ├── api.js
            └── calc.js
```

---

## Docker Compose

```yaml
# docker-compose.yml
version: '3.9'

services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER}"]
      interval: 5s
      timeout: 5s
      retries: 5

  backend:
    build: ./backend
    command: >
      sh -c "python manage.py migrate &&
             python manage.py collectstatic --noinput &&
             gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 3"
    volumes:
      - ./backend:/app
      - static_volume:/app/staticfiles
    env_file: .env
    depends_on:
      db:
        condition: service_healthy

  frontend:
    build: ./frontend
    volumes:
      - static_volume:/app/staticfiles
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  postgres_data:
  static_volume:
```

---

## Environment Variables

```bash
# .env.example
POSTGRES_DB=sigabk
POSTGRES_USER=sigabk_user
POSTGRES_PASSWORD=changeme_strong_password
DATABASE_URL=postgresql://sigabk_user:changeme_strong_password@db:5432/sigabk
SECRET_KEY=django-insecure-changeme-in-production
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost
```

---

## Backend — Django

### requirements.txt
```
Django==5.0.6
djangorestframework==3.15.2
django-cors-headers==4.4.0
psycopg2-binary==2.9.9
gunicorn==22.0.0
python-decouple==3.8
```

### backend/Dockerfile
```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
```

### config/settings.py — Key Settings

```python
from decouple import config

SECRET_KEY = config('SECRET_KEY')
DEBUG = config('DEBUG', default=False, cast=bool)
ALLOWED_HOSTS = config('ALLOWED_HOSTS', default='').split(',')

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'corsheaders',
    'apps.core',
    'apps.sop',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',  # must be first
    'django.middleware.security.SecurityMiddleware',
    # ... rest of default middleware
]

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': config('POSTGRES_DB'),
        'USER': config('POSTGRES_USER'),
        'PASSWORD': config('POSTGRES_PASSWORD'),
        'HOST': 'db',
        'PORT': '5432',
    }
}

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework.authentication.SessionAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
    ],
}

CORS_ALLOWED_ORIGINS = config('CORS_ALLOWED_ORIGINS', default='').split(',')
CORS_ALLOW_CREDENTIALS = True

SESSION_COOKIE_SAMESITE = 'Lax'
CSRF_COOKIE_SAMESITE = 'Lax'
CSRF_TRUSTED_ORIGINS = config('CORS_ALLOWED_ORIGINS', default='').split(',')
```

### apps/core/models.py

```python
import uuid
import math
from django.db import models

JKE = 79200  # Jam Kerja Efektif dalam menit per tahun — KONSTANTA

class Kedeputian(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nama = models.CharField(max_length=255)
    short_name = models.CharField(max_length=50)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.nama

class Direktorat(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    kedeputian = models.ForeignKey(Kedeputian, on_delete=models.CASCADE, related_name='direktorats')
    kode = models.CharField(max_length=20)
    nama = models.CharField(max_length=255)
    urutan = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['urutan', 'kode']

    def __str__(self):
        return f"{self.kode} — {self.nama}"

class Tim(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    direktorat = models.ForeignKey(Direktorat, on_delete=models.CASCADE, related_name='tims')
    kode = models.CharField(max_length=20)
    nama = models.CharField(max_length=255)
    urutan = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['urutan', 'kode']

    def __str__(self):
        return f"{self.kode} — {self.nama}"

    def get_total_fte(self):
        """Sum all Te from all aktivitas in this Tim, divided by JKE."""
        from apps.sop.models import Aktivitas
        aktivitas_qs = Aktivitas.objects.filter(sop__probis__tim=self)
        total_te = sum(a.get_te() for a in aktivitas_qs)
        return total_te / JKE

    def get_headcount(self):
        """Ceiling of total FTE — ONLY rounding point in the entire system."""
        return math.ceil(self.get_total_fte())

class Probis(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tim = models.ForeignKey(Tim, on_delete=models.CASCADE, related_name='probis_set')
    kode = models.CharField(max_length=30)
    nama = models.CharField(max_length=255)
    urutan = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['urutan', 'kode']
        verbose_name_plural = 'probis'

    def __str__(self):
        return f"{self.kode} — {self.nama}"
```

### apps/sop/models.py

```python
import uuid
from decimal import Decimal
from django.db import models
from django.core.validators import MinValueValidator

JKE = 79200

CF_CHOICES = [(Decimal('0.4'), 'Integrated (0.4)'), (Decimal('0.7'), 'Linked (0.7)'), (Decimal('1.0'), 'Standalone (1.0)')]
AF_CHOICES = [(Decimal('0.1'), 'Highly Automated (0.1)'), (Decimal('0.5'), 'System-Assisted (0.5)'), (Decimal('1.0'), 'Manual (1.0)')]
BF_CHOICES = [(Decimal('0.2'), 'Bulk (0.2)'), (Decimal('0.6'), 'Scheduled (0.6)'), (Decimal('1.0'), 'Real-Time (1.0)')]
PF_CHOICES = [(Decimal('0.0'), 'External (0.0)'), (Decimal('0.2'), 'Approver (0.2)'), (Decimal('0.5'), 'Joint/Conditional (0.5)'), (Decimal('1.0'), 'Primary (1.0)')]
EF_CHOICES = [(0, 'External/Parallel-Sub (0)'), (1, 'Internal/Parallel-Max (1)')]

class SOP(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    probis = models.ForeignKey('core.Probis', on_delete=models.CASCADE, related_name='sops')
    kode = models.CharField(max_length=40)
    nama = models.CharField(max_length=255)
    urutan = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['urutan', 'kode']
        verbose_name = 'SOP'

    def __str__(self):
        return f"{self.kode} — {self.nama}"

    def get_fte(self):
        total_te = sum(a.get_te() for a in self.aktivitas_set.all())
        return total_te / JKE

class Aktivitas(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sop = models.ForeignKey(SOP, on_delete=models.CASCADE, related_name='aktivitas_set')
    urutan = models.IntegerField(default=0)
    kegiatan = models.CharField(max_length=500)
    output = models.CharField(max_length=500, blank=True, default='')

    # Source values from SOP document
    t_sop = models.DecimalField(max_digits=10, decimal_places=2, default=0,
                                 validators=[MinValueValidator(0)])  # menit
    v = models.DecimalField(max_digits=10, decimal_places=2, default=0,
                             validators=[MinValueValidator(0)])        # volume per tahun

    # Correction factors
    cf = models.DecimalField(max_digits=3, decimal_places=1, choices=CF_CHOICES, default=Decimal('1.0'))
    af = models.DecimalField(max_digits=3, decimal_places=1, choices=AF_CHOICES, default=Decimal('1.0'))
    bf = models.DecimalField(max_digits=3, decimal_places=1, choices=BF_CHOICES, default=Decimal('1.0'))
    pf = models.DecimalField(max_digits=3, decimal_places=1, choices=PF_CHOICES, default=Decimal('1.0'))
    ef = models.IntegerField(choices=EF_CHOICES, default=1)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['urutan']
        verbose_name_plural = 'aktivitas'

    def get_te(self):
        """Te = T_SOP × V × Cf × Af × Bf × Pf × Ef — NEVER store this value."""
        return float(self.t_sop) * float(self.v) * float(self.cf) * float(self.af) * float(self.bf) * float(self.pf) * self.ef

    def get_fte(self):
        return self.get_te() / JKE
```

### Serializers — Key Pattern

```python
# apps/sop/serializers.py
from rest_framework import serializers
from .models import Aktivitas, SOP

class AktivitasSerializer(serializers.ModelSerializer):
    te = serializers.SerializerMethodField()
    fte = serializers.SerializerMethodField()

    class Meta:
        model = Aktivitas
        fields = [
            'id', 'sop', 'urutan', 'kegiatan', 'output',
            't_sop', 'v', 'cf', 'af', 'bf', 'pf', 'ef',
            'te', 'fte',  # computed, read-only
            'created_at', 'updated_at'
        ]
        read_only_fields = ['te', 'fte', 'created_at', 'updated_at']

    def get_te(self, obj):
        return round(obj.get_te(), 4)

    def get_fte(self, obj):
        return round(obj.get_fte(), 6)

class SOPSerializer(serializers.ModelSerializer):
    aktivitas = AktivitasSerializer(many=True, read_only=True, source='aktivitas_set')
    fte = serializers.SerializerMethodField()

    class Meta:
        model = SOP
        fields = ['id', 'probis', 'kode', 'nama', 'urutan', 'aktivitas', 'fte']

    def get_fte(self, obj):
        return round(obj.get_fte(), 6)
```

### API Views Pattern

```python
# Use ModelViewSet for standard CRUD
# Add custom actions for stats

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

class TimViewSet(viewsets.ModelViewSet):
    queryset = Tim.objects.all()
    serializer_class = TimSerializer

    @action(detail=True, methods=['get'])
    def stats(self, request, pk=None):
        tim = self.get_object()
        return Response({
            'id': str(tim.id),
            'kode': tim.kode,
            'nama': tim.nama,
            'total_fte': round(tim.get_total_fte(), 4),
            'headcount': tim.get_headcount(),
        })
```

### config/urls.py

```python
from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter

router = DefaultRouter()
# Register all viewsets here

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include(router.urls)),
    path('api/auth/', include('apps.auth_api.urls')),  # custom auth endpoints
]
```

---

## Frontend — React

### frontend/Dockerfile
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json .
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
```

### frontend/nginx.conf
```nginx
server {
    listen 80;
    root /usr/share/nginx/html;

    # React SPA — all routes go to index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy API calls to Django
    location /api/ {
        proxy_pass http://backend:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-CSRFToken $http_x_csrftoken;
    }

    # Django static files
    location /static/ {
        proxy_pass http://backend:8000;
    }
}
```

### package.json — Key Dependencies
```json
{
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0",
    "axios": "^1.7.3"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.1",
    "vite": "^5.3.4"
  }
}
```

### vite.config.js
```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
    }
  }
})
```

### src/lib/calc.js — THE CORE CALCULATION (never modify JKE)
```javascript
export const JKE = 79200; // menit per tahun — KONSTANTA, tidak boleh berubah

export const FACTOR_OPTIONS = {
  cf: [
    { value: 1.0, label: 'Standalone', desc: 'Tidak terkait langkah sebelum/sesudah', tier: 'bad' },
    { value: 0.7, label: 'Linked', desc: 'Terkait tapi ganti tools/layar', tier: 'mid' },
    { value: 0.4, label: 'Integrated', desc: 'Sub-step dalam tools/screen yang sama', tier: 'good' },
  ],
  af: [
    { value: 1.0, label: 'Manual', desc: 'Fisik, paper-based, manual typing', tier: 'bad' },
    { value: 0.5, label: 'System-Assisted', desc: 'Digital tapi perlu input manual', tier: 'mid' },
    { value: 0.1, label: 'Highly Automated', desc: 'Script/API/automated trigger', tier: 'good' },
  ],
  bf: [
    { value: 1.0, label: 'Real-Time', desc: 'Harus dikerjakan segera saat tiba', tier: 'bad' },
    { value: 0.6, label: 'Scheduled', desc: 'Dikerjakan dalam slot waktu terjadwal', tier: 'mid' },
    { value: 0.2, label: 'Bulk', desc: 'Diproses massal dalam satu batch', tier: 'good' },
  ],
  pf: [
    { value: 1.0, label: 'Primary (1.0)', desc: 'Pelaksana utama, full ownership', tier: 'neutral' },
    { value: 0.5, label: 'Joint (0.5)', desc: 'Kolaborasi setara dengan unit lain', tier: 'mid' },
    { value: 0.2, label: 'Approver (0.2)', desc: 'Hanya review/tanda tangan', tier: 'good' },
    { value: 0.5, label: 'Conditional (0.5)', desc: 'Terjadi hanya pada kondisi tertentu', tier: 'mid' },
    { value: 0.0, label: 'External (0.0)', desc: 'Unit lain, exclude dari perhitungan', tier: 'excluded' },
  ],
  ef: [
    { value: 1, label: 'Internal', desc: 'Dikerjakan unit ini', tier: 'good' },
    { value: 0, label: 'External', desc: 'Unit lain, EXCLUDE', tier: 'excluded' },
    { value: 1, label: 'Parallel-Max', desc: 'Paralel — durasi terpanjang', tier: 'mid' },
    { value: 0, label: 'Parallel-Sub', desc: 'Paralel — durasi lebih pendek, EXCLUDE', tier: 'excluded' },
  ],
};

export const calcTe = (aktivitas) => {
  const { t_sop, v, cf, af, bf, pf, ef } = aktivitas;
  return parseFloat(t_sop) * parseFloat(v) * parseFloat(cf) * parseFloat(af) * parseFloat(bf) * parseFloat(pf) * parseInt(ef);
};

export const calcFteFromActivities = (activities) => {
  const totalTe = activities.reduce((sum, a) => sum + calcTe(a), 0);
  return totalTe / JKE;
};

export const calcHeadcount = (fte) => Math.ceil(fte);

export const isExcluded = (aktivitas) => aktivitas.ef === 0 || aktivitas.ef === '0';
```

### src/lib/api.js — API Client
```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Auto-attach CSRF token
api.interceptors.request.use((config) => {
  const csrfToken = document.cookie
    .split('; ')
    .find(row => row.startsWith('csrftoken='))
    ?.split('=')[1];
  if (csrfToken) config.headers['X-CSRFToken'] = csrfToken;
  return config;
});

// Auth
export const login = (username, password) =>
  api.post('/auth/login/', { username, password });
export const logout = () => api.post('/auth/logout/');
export const getMe = () => api.get('/auth/me/');

// Core
export const getDashboard = () => api.get('/kedeputian/');
export const getDirektorat = (id) => api.get(`/direktorat/${id}/`);
export const getDirektoratStats = (id) => api.get(`/direktorat/${id}/stats/`);
export const createDirektorat = (data) => api.post('/direktorat/', data);
export const updateDirektorat = (id, data) => api.put(`/direktorat/${id}/`, data);
export const deleteDirektorat = (id) => api.delete(`/direktorat/${id}/`);

export const getTim = (id) => api.get(`/tim/${id}/`);
export const getTimStats = (id) => api.get(`/tim/${id}/stats/`);
export const createTim = (data) => api.post('/tim/', data);
export const updateTim = (id, data) => api.put(`/tim/${id}/`, data);
export const deleteTim = (id) => api.delete(`/tim/${id}/`);

export const createProbis = (data) => api.post('/probis/', data);
export const updateProbis = (id, data) => api.put(`/probis/${id}/`, data);
export const deleteProbis = (id) => api.delete(`/probis/${id}/`);

// SOP
export const getSOP = (id) => api.get(`/sop/${id}/`);
export const createSOP = (data) => api.post('/sop/', data);
export const updateSOP = (id, data) => api.put(`/sop/${id}/`, data);
export const deleteSOP = (id) => api.delete(`/sop/${id}/`);

// Aktivitas
export const getAktivitasBySOP = (sopId) =>
  api.get(`/aktivitas/?sop=${sopId}`);
export const createAktivitas = (data) => api.post('/aktivitas/', data);
export const patchAktivitas = (id, data) => api.patch(`/aktivitas/${id}/`, data);
export const deleteAktivitas = (id) => api.delete(`/aktivitas/${id}/`);

export default api;
```

### src/styles/globals.css — CSS Variables
```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');

:root {
  /* Nusantara Brand Colors */
  --jagawana: #428A40;
  --khatulistiwa: #185088;
  --saka: #EE2F24;
  --buana-dark: #242421;
  --buana-light: #FBF9D5;
  --terakota: #DBAF6C;
  --pertiwi: #FBF9D5;

  /* Derived */
  --jagawana-alpha: rgba(66, 138, 64, 0.15);
  --khatulistiwa-alpha: rgba(24, 80, 136, 0.15);
  --saka-alpha: rgba(238, 47, 36, 0.12);
  --terakota-alpha: rgba(219, 175, 108, 0.15);

  /* Surfaces */
  --bg-app: #242421;
  --bg-sidebar: #1e1d1a;
  --bg-card: #2d2c28;
  --bg-card-hover: #353430;
  --bg-input: #1a1917;

  /* Borders */
  --border-default: rgba(219, 175, 108, 0.2);
  --border-focus: rgba(219, 175, 108, 0.5);

  /* Text */
  --text-primary: #FBF9D5;
  --text-secondary: rgba(251, 249, 213, 0.6);
  --text-muted: rgba(251, 249, 213, 0.35);
  --text-on-green: #fff;

  /* Factor tier colors */
  --tier-bad: #EE2F24;
  --tier-mid: #DBAF6C;
  --tier-good: #428A40;
  --tier-excluded: rgba(251, 249, 213, 0.3);
  --tier-neutral: #185088;

  /* Typography */
  --font-sans: 'Plus Jakarta Sans', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', 'Courier New', monospace;

  /* Spacing */
  --sidebar-width: 260px;
  --header-height: 56px;
}

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

body {
  font-family: var(--font-sans);
  background: var(--bg-app);
  color: var(--text-primary);
  line-height: 1.5;
  font-size: 14px;
}

/* Scrollbar */
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--border-default); border-radius: 3px; }

/* Base elements */
input, select, textarea {
  font-family: var(--font-sans);
  background: var(--bg-input);
  border: 1px solid var(--border-default);
  border-radius: 6px;
  color: var(--text-primary);
  padding: 6px 10px;
  font-size: 13px;
  transition: border-color 0.15s;
  outline: none;
}
input:focus, select:focus { border-color: var(--border-focus); }

button {
  font-family: var(--font-sans);
  cursor: pointer;
  border: none;
  border-radius: 6px;
  font-weight: 600;
  transition: opacity 0.15s, transform 0.1s;
}
button:active { transform: scale(0.98); }

.btn-primary {
  background: var(--jagawana);
  color: var(--text-on-green);
  padding: 8px 16px;
  font-size: 13px;
}
.btn-secondary {
  background: var(--bg-card);
  color: var(--text-secondary);
  border: 1px solid var(--border-default);
  padding: 8px 16px;
  font-size: 13px;
}
.btn-danger {
  background: transparent;
  color: var(--saka);
  border: 1px solid transparent;
  padding: 4px 8px;
  font-size: 13px;
}
.btn-danger:hover { background: var(--saka-alpha); }

/* Number/FTE display */
.mono { font-family: var(--font-mono); }
.fte-value {
  font-family: var(--font-mono);
  font-weight: 600;
  color: var(--terakota);
  font-size: 13px;
}
.headcount-value {
  font-family: var(--font-mono);
  font-weight: 800;
  color: var(--jagawana);
  font-size: 22px;
}
```

### src/hooks/useAutoSave.js
```javascript
import { useCallback, useRef } from 'react';

export function useAutoSave(saveFn, delay = 500) {
  const timer = useRef(null);
  const pendingRef = useRef(false);

  const save = useCallback((...args) => {
    pendingRef.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      await saveFn(...args);
      pendingRef.current = false;
    }, delay);
  }, [saveFn, delay]);

  return { save, isPending: pendingRef.current };
}
```

---

## Key UI Patterns

### FteBadge Component
```jsx
// Shows FTE value in terakota monospace, headcount in jagawana
// Props: fte (number), showHeadcount (bool)
export function FteBadge({ fte, showHeadcount = false }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <span className="fte-value">{fte.toFixed(4)} FTE</span>
      {showHeadcount && (
        <span className="headcount-value">{Math.ceil(fte)}</span>
      )}
    </div>
  );
}
```

### FactorSelect Component
```jsx
// Color-coded dropdown for Cf/Af/Bf/Pf/Ef
// tier: 'bad' (saka/red), 'mid' (terakota/amber), 'good' (jagawana/green), 'excluded' (muted)
export function FactorSelect({ field, value, onChange, options }) {
  const current = options.find(o => o.value == value);
  const tierColor = {
    bad: 'var(--saka)',
    mid: 'var(--terakota)',
    good: 'var(--jagawana)',
    excluded: 'var(--tier-excluded)',
    neutral: 'var(--khatulistiwa)',
  }[current?.tier] || 'var(--text-secondary)';

  return (
    <select
      value={value}
      onChange={e => onChange(field, e.target.value)}
      style={{ color: tierColor, borderColor: tierColor + '60' }}
    >
      {options.map(o => (
        <option key={`${o.value}-${o.label}`} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
```

### Excluded Row Styling
```jsx
// In SOP editor table, rows where ef === 0:
const rowStyle = isExcluded(aktivitas) ? {
  background: 'rgba(238, 47, 36, 0.06)',
  opacity: 0.65,
} : {};
```

### Auto-save Status Indicator
```jsx
// Top right of SOP editor
function SaveStatus({ status }) {
  // status: 'idle' | 'saving' | 'saved' | 'error'
  const messages = {
    idle: '',
    saving: '● Menyimpan...',
    saved: '✓ Tersimpan',
    error: '✗ Gagal menyimpan',
  };
  const colors = {
    saving: 'var(--terakota)',
    saved: 'var(--jagawana)',
    error: 'var(--saka)',
  };
  return (
    <span style={{ fontSize: 12, color: colors[status], fontWeight: 500 }}>
      {messages[status]}
    </span>
  );
}
```

---

## Initial Data Seed

Create a management command `backend/apps/core/management/commands/seed.py` that creates:

```python
# Seed data for development
kedeputian = Kedeputian.objects.create(
    nama="Deputi Transformasi Hijau dan Digital",
    short_name="Deputi THD"
)

direktorats = [
    {"kode": "DKA", "nama": "Direktorat Pengembangan Ekosistem Digital", "urutan": 1},
    {"kode": "DKB", "nama": "Direktorat Data dan Kecerdasan Buatan", "urutan": 2},
    {"kode": "DKC", "nama": "Direktorat Transformasi Hijau", "urutan": 3},
]

# Also create superuser: admin / admin123 (dev only)
```

Run with: `python manage.py seed`

---

## Development Quick Start

```bash
# 1. Clone and setup
cp .env.example .env

# 2. Start all services
docker-compose up --build

# 3. In another terminal, run migrations + seed
docker-compose exec backend python manage.py migrate
docker-compose exec backend python manage.py seed
docker-compose exec backend python manage.py createsuperuser

# 4. Access
# App:        http://localhost
# Django Admin: http://localhost/admin
# API:        http://localhost/api/
```

---

## Common Pitfalls to Avoid

1. **Never store `te` or `fte` in the database.** Always compute on read. If you see a migration adding `te` or `fte` columns to Aktivitas, that is wrong.

2. **Never round per SOP or per Probis.** `math.ceil()` only in `Tim.get_headcount()`.

3. **Never use `django.conf.settings.JKE`.** JKE = 79200 is a domain constant, not a configuration value. It lives in `calc.js` on the frontend and as a module-level constant in models.py.

4. **CSRF token is required for all POST/PUT/PATCH/DELETE.** The axios interceptor handles this automatically — don't add it manually anywhere else.

5. **Factor values are Decimal in Python, float in JavaScript.** Don't use `==` comparison for Decimal in Python — use `== Decimal('0.4')` or cast with `float()`.

6. **All primary keys are UUID.** Don't use integer PKs anywhere. Use `str(uuid)` when putting in URL paths.

7. **Pf=0.5 can mean two different things** (Joint vs Conditional) — but mathematically they produce the same result. Store only the numeric value, not the semantic label.

---

## Testing Checklist

Before considering a feature complete:
- [ ] Creating a Tim with zero SOPs shows 0.000 FTE and 0 headcount
- [ ] Adding an aktivitas with Ef=0 does not contribute to Tim FTE
- [ ] Adding an aktivitas with Ef=1 immediately updates Tim FTE in sidebar
- [ ] Headcount = ceil(Tim FTE) — verify with edge cases like 0.001, 1.0, 1.001
- [ ] Auto-save triggers on every field change, not on blur only
- [ ] Changing Cf from Standalone(1.0) to Integrated(0.4) reduces Te by 60%
- [ ] All API endpoints return 401 if not authenticated
- [ ] CSRF validation works on all write endpoints
