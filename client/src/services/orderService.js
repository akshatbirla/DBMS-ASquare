import api from './api';

export const orderService = {
  async checkout(payload) {
    const { data } = await api.post('/checkout', payload);
    return data.data;
  },
  async getMyOrders() {
    const { data } = await api.get('/orders/mine');
    return data.data;
  },
  async listOrders(params = {}) {
    const { data } = await api.get('/orders', { params });
    return { items: data.data, pageInfo: data.pageInfo };
  },
  async getOrderDetail(id) {
    const { data } = await api.get(`/orders/${id}`);
    return data.data;
  },
  async markPaid(id) {
    const { data } = await api.put(`/orders/${id}/mark-paid`);
    return data.data;
  },
  async refundOrder(id, payload) {
    const { data } = await api.put(`/orders/${id}/refund`, payload);
    return data.data;
  },
  async validatePromo(code, showId) {
    const { data } = await api.post('/promos/validate', { code, showId });
    return data.data;
  },
  async listPromos() {
    const { data } = await api.get('/promos');
    return data.data;
  },
  async createPromo(payload) {
    const { data } = await api.post('/promos', payload);
    return data.data;
  },
  async updatePromo(id, payload) {
    const { data } = await api.put(`/promos/${id}`, payload);
    return data.data;
  },
  async deletePromo(id) {
    const { data } = await api.delete(`/promos/${id}`);
    return data.data;
  },
  async listVenues() {
    const { data } = await api.get('/venues');
    return data.data;
  },
  async createVenue(payload) {
    const { data } = await api.post('/venues', payload);
    return data.data;
  },
  async updateVenue(id, payload) {
    const { data } = await api.put(`/venues/${id}`, payload);
    return data.data;
  },
  async deleteVenue(id) {
    const { data } = await api.delete(`/venues/${id}`);
    return data.data;
  },
  async getOrganizerBySlug(slug) {
    const { data } = await api.get(`/organizers/${slug}`);
    return data.data;
  },
  async getMyOrganizer() {
    const { data } = await api.get('/organizers/mine');
    return data.data;
  },
  async updateMyOrganizer(payload) {
    const { data } = await api.put('/organizers/mine', payload);
    return data.data;
  },
};
