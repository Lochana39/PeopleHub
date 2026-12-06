import apiClient from './client';
import { cleanParams } from './params';

const data = (response) => response.data;

export const employeeApi = {
  list: (params) => apiClient.get('/employees', { params: cleanParams(params) }).then(data),

  get: (id) => apiClient.get(`/employees/${id}`).then(data),

  create: (body) => apiClient.post('/employees', body).then(data),

  update: (id, body) => apiClient.put(`/employees/${id}`, body).then(data),

  changeStatus: (id, status) => apiClient.patch(`/employees/${id}/status`, { status }).then(data),

  attendance: (id, params) =>
    apiClient.get(`/employees/${id}/attendance`, { params: cleanParams(params) }).then(data),
};