
import { apiRequest } from './api.js';

export const orderService = {
  // The cart only sends item IDs and quantities - the server works out the prices.
  async create({ customerName, customerContact, orderType, notes, items }) {
    const body = {
      customerName,
      customerContact,
      orderType,
      notes,
      items: items.map(({ menuItemId, quantity }) => ({ menuItemId, quantity }))
    };

    return (await apiRequest('/orders', {
      method: 'POST',
      body
    })).data;
  },

  async getById(id, signal) {
    return (await apiRequest(`/orders/${encodeURIComponent(id)}`, {
      signal,
      auth: true
    })).data;
  },

  async track(orderNumber, signal) {
    return (await apiRequest(`/orders/track/${encodeURIComponent(orderNumber.trim())}`, {
      signal
    })).data;
  },

  // ----- staff only -----
  async getAll({ status, date, search } = {}, signal) {
    const params = new URLSearchParams();

    if (status) params.set('status', status);
    if (date) params.set('date', date);
    if (search) params.set('search', search);

    const query = params.toString() ? `?${params}` : '';

    return (await apiRequest(`/orders${query}`, {
      signal,
      auth: true
    })).data;
  },

  async updateStatus(id, status) {
    return apiRequest(`/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
      auth: true
    });
  }
};
