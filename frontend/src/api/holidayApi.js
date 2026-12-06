import apiClient from './client';
import { cleanParams } from './params';

const data = (response) => response.data;

export const holidayApi = {
  list: (year) => apiClient.get('/holidays', { params: cleanParams({ year }) }).then(data),

  create: (body) => apiClient.post('/holidays', body).then(data),

  remove: (id) => apiClient.delete(`/holidays/${id}`),
};