import axios from 'axios';
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });
api.interceptors.request.use(config => { const token = localStorage.getItem('juris_token'); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });
export const publicApi = {
  loaderSettings: () => api.get('/public/loader-settings').then(r => r.data),
  bootstrap: () => api.get('/public/bootstrap').then(r => r.data),
  page: slug => api.get(`/public/pages/${slug}`).then(r => r.data),
  content: (type, params) => api.get(`/public/content/${type}`, { params }).then(r => r.data),
  contentItem: (type, slug) => api.get(`/public/content/${type}/${slug}`).then(r => r.data),
  consultation: data => api.post('/public/consultations', data).then(r => r.data)
};
export const adminApi = {
  login: data => api.post('/auth/login', data).then(r => r.data), dashboard: () => api.get('/admin/dashboard').then(r => r.data),
  pages: () => api.get('/admin/pages').then(r => r.data), page: (id, data) => api.put(`/admin/pages/${id}`, data).then(r => r.data),
  content: type => api.get('/admin/content', { params: type ? { type } : {} }).then(r => r.data),
  createContent: data => api.post('/admin/content', data).then(r => r.data), updateContent: (id, data) => api.put(`/admin/content/${id}`, data).then(r => r.data),
  deleteContent: id => api.delete(`/admin/content/${id}`).then(r => r.data), duplicateContent: id => api.post(`/admin/content/${id}/duplicate`).then(r => r.data),
  consultations: () => api.get('/admin/consultations').then(r => r.data), updateConsultation: (id, data) => api.put(`/admin/consultations/${id}`, data).then(r => r.data),
  settings: () => api.get('/admin/settings').then(r => r.data), updateSettings: data => api.put('/admin/settings', data).then(r => r.data),
  media: () => api.get('/admin/media').then(r => r.data), upload: form => api.post('/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data),
  replaceMedia: (id, form) => api.post(`/upload/${id}/replace`, form, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data),
  updateMedia: (id, data) => api.put(`/upload/${id}`, data).then(r => r.data), deleteMedia: id => api.delete(`/upload/${id}`).then(r => r.data)
};