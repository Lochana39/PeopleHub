import apiClient from './client';

export const designationApi = {
  list: () => apiClient.get('/designations').then((response) => response.data),
};