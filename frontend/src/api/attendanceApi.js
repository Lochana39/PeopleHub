import apiClient from './client';
import { cleanParams } from './params';

const data = (response) => response.data;

export const attendanceApi = {
  // ---- the signed-in user's own attendance
  today: () => apiClient.get('/attendance/me/today').then(data),
  checkIn: () => apiClient.post('/attendance/check-in').then(data),
  checkOut: () => apiClient.post('/attendance/check-out').then(data),
  myHistory: (params) => apiClient.get('/attendance/me', { params: cleanParams(params) }).then(data),
  mySummary: (month) => apiClient.get('/attendance/me/summary', { params: { month } }).then(data),

  // ---- everyone's attendance (ADMIN and HR)
  list: (params) => apiClient.get('/attendance', { params: cleanParams(params) }).then(data),
  summary: (params) => apiClient.get('/attendance/summary', { params: cleanParams(params) }).then(data),
  correct: (id, body) => apiClient.patch(`/attendance/${id}/correction`, body).then(data),
};