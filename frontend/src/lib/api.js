import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const csrfToken = document.cookie
    .split('; ')
    .find(row => row.startsWith('csrftoken='))
    ?.split('=')[1];
  if (csrfToken) config.headers['X-CSRFToken'] = csrfToken;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const login = (username, password) =>
  api.post('/auth/login/', { username, password });
export const logout = () => api.post('/auth/logout/');
export const getMe = () => api.get('/auth/me/');

// Kedeputian
export const getKedeputianList = () => api.get('/kedeputian/');
export const getKedeputian = (id) => api.get(`/kedeputian/${id}/`);

// Direktorat
export const getDirektoratList = () => api.get('/direktorat/');
export const getDirektorat = (id) => api.get(`/direktorat/${id}/`);
export const getDirektoratStats = (id) => api.get(`/direktorat/${id}/stats/`);
export const createDirektorat = (data) => api.post('/direktorat/', data);
export const updateDirektorat = (id, data) => api.put(`/direktorat/${id}/`, data);
export const deleteDirektorat = (id) => api.delete(`/direktorat/${id}/`);

// Tim
export const getTimList = (params) => api.get('/tim/', { params });
export const getTim = (id) => api.get(`/tim/${id}/`);
export const getTimStats = (id) => api.get(`/tim/${id}/stats/`);
export const createTim = (data) => api.post('/tim/', data);
export const updateTim = (id, data) => api.put(`/tim/${id}/`, data);
export const deleteTim = (id) => api.delete(`/tim/${id}/`);

// Probis
export const getProbisList = (params) => api.get('/probis/', { params });
export const createProbis = (data) => api.post('/probis/', data);
export const updateProbis = (id, data) => api.put(`/probis/${id}/`, data);
export const deleteProbis = (id) => api.delete(`/probis/${id}/`);

// SOP
export const getSOPList = (params) => api.get('/sop/', { params });
export const getSOP = (id) => api.get(`/sop/${id}/`);
export const createSOP = (data) => api.post('/sop/', data);
export const updateSOP = (id, data) => api.put(`/sop/${id}/`, data);
export const deleteSOP = (id) => api.delete(`/sop/${id}/`);

// Aktivitas
export const getAktivitasBySOP = (sopId) => api.get('/aktivitas/', { params: { sop: sopId } });
export const createAktivitas = (data) => api.post('/aktivitas/', data);
export const patchAktivitas = (id, data) => api.patch(`/aktivitas/${id}/`, data);
export const deleteAktivitas = (id) => api.delete(`/aktivitas/${id}/`);
export const bulkUpdateAktivitas = (data) => api.post('/aktivitas/bulk-update/', data);

// Stats
export const getStatsSummary = () => api.get('/stats/summary/');

export default api;
