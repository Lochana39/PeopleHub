import apiClient from './client';

export const authApi = {
  login: (email, password) =>
    apiClient.post('/auth/login', { email, password }).then((response) => response.data),

  me: () => apiClient.get('/auth/me').then((response) => response.data),

  logout: () => apiClient.post('/auth/logout'),

  changePassword: (currentPassword, newPassword) =>
    apiClient.post('/auth/change-password', { currentPassword, newPassword }),

  forgotPassword: (email) =>
    apiClient.post('/auth/forgot-password', { email }).then((response) => response.data),

  resetPassword: (token, newPassword) =>
    apiClient.post('/auth/reset-password', { token, newPassword }),
};