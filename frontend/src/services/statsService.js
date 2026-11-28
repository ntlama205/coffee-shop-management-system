
import { apiRequest } from './api.js';

export const statsService = {
  async getSummary(date, signal) {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    return (await apiRequest(`/stats/summary${query}`, {
      auth: true,
      signal
    })).data;
  }
};

export const healthService = {
  async check(signal) {
    return apiRequest('/health', { signal });
  }
};
