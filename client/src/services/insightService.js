import api from './api';

export const insightService = {
  async getPublicStats() {
    const { data } = await api.get('/insights/public-stats');
    return data.data;
  },
  async getCrewOverview() {
    const { data } = await api.get('/insights/crew-overview');
    return data.data;
  },
  async getOverview() {
    const { data } = await api.get('/insights/overview');
    return data.data;
  },
  async getShowNumbers() {
    const { data } = await api.get('/insights/show-numbers');
    return data.data;
  },
  async getTicketSales() {
    const { data } = await api.get('/insights/ticket-sales');
    return data.data;
  },
  async getPromoUsage() {
    const { data } = await api.get('/insights/promo-usage');
    return data.data;
  },
  async getCheckinNumbers() {
    const { data } = await api.get('/insights/checkin');
    return data.data;
  },
  async getMonthlyBookings() {
    const { data } = await api.get('/insights/monthly-bookings');
    return data.data;
  },
  async getTopShows() {
    const { data } = await api.get('/insights/top-shows');
    return data.data;
  },
  async getTagWise() {
    const { data } = await api.get('/insights/tag-wise');
    return data.data;
  },
  async downloadCsv(type) {
    const response = await api.get(`/insights/export/${type}.csv`, {
      responseType: 'blob',
    });
    return response.data;
  },
};
