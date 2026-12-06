import apiClient from './client';
import { cleanParams } from './params';

const data = (response) => response.data;

export const leaveApi = {
  // ---- the signed-in user's own leave
  apply: (body) => apiClient.post('/leaves', body).then(data),
  myRequests: (params) => apiClient.get('/leaves/me', { params: cleanParams(params) }).then(data),
  balances: (year) => apiClient.get('/leaves/balances/me', { params: cleanParams({ year }) }).then(data),
  get: (id) => apiClient.get(`/leaves/${id}`).then(data),
  cancel: (id) => apiClient.patch(`/leaves/${id}/cancel`).then(data),

  // ---- all requests and decisions (ADMIN and HR)
  listAll: (params) => apiClient.get('/leaves', { params: cleanParams(params) }).then(data),
  approve: (id) => apiClient.patch(`/leaves/${id}/approve`).then(data),
  reject: (id, reason) => apiClient.patch(`/leaves/${id}/reject`, { reason }).then(data),
};