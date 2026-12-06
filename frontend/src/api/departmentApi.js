import apiClient from './client';
import { cleanParams } from './params';

const data = (response) => response.data;

export const departmentApi = {
  list: (params) => apiClient.get('/departments', { params: cleanParams(params) }).then(data),

  // Every department, for dropdowns (the server allows at most 100 per page).
  listAll: () =>
    apiClient.get('/departments', { params: { size: 100, sortBy: 'name' } }).then((r) => r.data.content),

  get: (id) => apiClient.get(`/departments/${id}`).then(data),

  create: (body) => apiClient.post('/departments', body).then(data),

  update: (id, body) => apiClient.put(`/departments/${id}`, body).then(data),

  remove: (id) => apiClient.delete(`/departments/${id}`),
};