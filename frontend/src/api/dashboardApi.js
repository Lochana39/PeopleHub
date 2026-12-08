import apiClient from './client';
import { cleanParams } from './params';

const data = (response) => response.data;

export const dashboardApi = {
  // ADMIN and HR. Both endpoints return the same shape.
  management: (role, departmentId) =>
    apiClient
      .get(role === 'ADMIN' ? '/dashboard/admin' : '/dashboard/hr', {
        params: cleanParams({ departmentId }),
      })
      .then(data),

  // Everyone: the signed-in user's own dashboard.
  employee: () => apiClient.get('/dashboard/employee').then(data),
};