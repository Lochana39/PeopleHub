import apiClient from './client';

const data = (response) => response.data;

export const profileApi = {
  get: () => apiClient.get('/me/profile').then(data),

  // Only phone and address can be changed by the employee.
  update: (body) => apiClient.put('/me/profile', body).then(data),
};