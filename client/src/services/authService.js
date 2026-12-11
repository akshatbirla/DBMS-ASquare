import api from './api';

export const authService = {
  async join(payload) {
    const { data } = await api.post('/auth/join', payload);
    return data.data;
  },
  async signin(payload) {
    const { data } = await api.post('/auth/signin', payload);
    return data.data;
  },
  async signout() {
    const { data } = await api.post('/auth/signout');
    return data.data;
  },
  async whoami() {
    const { data } = await api.get('/auth/whoami');
    return data.data;
  },
  async devSwitch(role) {
    const { data } = await api.post('/auth/dev-switch', { role });
    return data.data;
  },
  async forgot(email) {
    const { data } = await api.post('/auth/forgot', { email });
    return data.data;
  },
  async reset(payload) {
    const { data } = await api.post('/auth/reset', payload);
    return data.data;
  },
  async listMembers(params = {}) {
    const { data } = await api.get('/members', { params });
    return { items: data.data, pageInfo: data.pageInfo };
  },
  async createMember(payload) {
    const { data } = await api.post('/members', payload);
    return data.data;
  },
  async updateMember(id, payload) {
    const { data } = await api.put(`/members/${id}`, payload);
    return data.data;
  },
  async toggleMember(id) {
    const { data } = await api.put(`/members/${id}/toggle`);
    return data.data;
  },
  async deleteMember(id) {
    const { data } = await api.delete(`/members/${id}`);
    return data.data;
  },
  async getAlerts() {
    const { data } = await api.get('/alerts/mine');
    return data.data;
  },
  async markAlertSeen(id) {
    const { data } = await api.put(`/alerts/${id}/seen`);
    return data.data;
  },
  async markAllAlertsSeen() {
    const { data } = await api.put('/alerts/seen-all');
    return data.data;
  },
};
