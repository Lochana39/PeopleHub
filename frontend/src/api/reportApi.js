import apiClient from './client';
import { cleanParams } from './params';

function filenameFrom(headers, fallback) {
  const disposition = headers?.['content-disposition'] ?? '';
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  return match ? decodeURIComponent(match[1]) : fallback;
}

/** Downloads a file through the API (so the sign-in token is sent) and saves it. */
export async function downloadFile(path, params, fallbackName) {
  const response = await apiClient.get(path, {
    params: cleanParams(params),
    responseType: 'blob',
  });

  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filenameFrom(response.headers, fallbackName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const reportApi = {
  json: (name, params) =>
    apiClient.get(`/reports/${name}`, { params: cleanParams(params) }).then((response) => response.data),

  csv: (name, params, fallbackName) =>
    downloadFile(`/reports/${name}`, { ...params, format: 'csv' }, fallbackName),
};