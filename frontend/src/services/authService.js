
import { apiRequest } from './api.js';

export const authService = {
  async login(username, password) {
    return (
      await apiRequest('/auth/login', {
        method: 'POST',
        body: { username, password }
      })
    ).data;
  },

  async me(signal) {
    return (
      await apiRequest('/auth/me', {
        auth: true,
        signal
      })
    ).data.user;
  }
};
