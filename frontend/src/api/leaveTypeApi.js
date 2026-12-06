import apiClient from './client';

const data = (response) => response.data;

export const leaveTypeApi = {
  list: (includeInactive = false) =>
    apiClient.get('/leave-types', { params: includeInactive ? { includeInactive: true } : {} }).then(data),

  create: (body) => apiClient.post('/leave-types', body).then(data),

  update: (id, body) => apiClient.put(`/leave-types/${id}`, body).then(data),
};