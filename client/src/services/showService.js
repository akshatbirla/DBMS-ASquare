import api from './api';

export const showService = {
  async listShows(params = {}) {
    const { data } = await api.get('/shows', { params });
    return { items: data.data, pageInfo: data.pageInfo };
  },
  async getShow(id) {
    const { data } = await api.get(`/shows/${id}`);
    return data.data;
  },
  async createShow(payload) {
    const { data } = await api.post('/shows', payload);
    return data.data;
  },
  async updateShow(id, payload) {
    const { data } = await api.put(`/shows/${id}`, payload);
    return data.data;
  },
  async deleteShow(id) {
    const { data } = await api.delete(`/shows/${id}`);
    return data.data;
  },
  async duplicateShow(id) {
    const { data } = await api.post(`/shows/${id}/duplicate`);
    return data.data;
  },
  async transition(id, action) {
    const { data } = await api.put(`/shows/${id}/${action}`);
    return data.data;
  },
  async listTags() {
    const { data } = await api.get('/tags');
    return data.data;
  },
  async createTag(payload) {
    const { data } = await api.post('/tags', payload);
    return data.data;
  },
  async updateTag(id, payload) {
    const { data } = await api.put(`/tags/${id}`, payload);
    return data.data;
  },
  async deleteTag(id) {
    const { data } = await api.delete(`/tags/${id}`);
    return data.data;
  },
  async getShowCrew(showId) {
    const { data } = await api.get(`/shows/${showId}/crew`);
    return data.data;
  },
  async assignCrew(showId, crewId) {
    const { data } = await api.post(`/shows/${showId}/crew`, { crew_id: crewId });
    return data.data;
  },
  async removeCrew(showId, crewId) {
    const { data } = await api.delete(`/shows/${showId}/crew/${crewId}`);
    return data.data;
  },
  async listTickets(showId) {
    const { data } = await api.get(`/shows/${showId}/tickets`);
    return data.data;
  },
  async createTicket(showId, payload) {
    const { data } = await api.post(`/shows/${showId}/tickets`, payload);
    return data.data;
  },
  async deleteTicket(ticketId) {
    const { data } = await api.delete(`/tickets/${ticketId}`);
    return data.data;
  },
  async createAddon(showId, payload) {
    const { data } = await api.post(`/shows/${showId}/addons`, payload);
    return data.data;
  },
  async createQuestion(showId, payload) {
    const { data } = await api.post(`/shows/${showId}/questions`, payload);
    return data.data;
  },
};
