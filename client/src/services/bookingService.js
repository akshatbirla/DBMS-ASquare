import api from './api';

export const bookingService = {
  async getMyPasses() {
    const { data } = await api.get('/bookings/mine');
    return data.data;
  },
  async listAllBookings(params = {}) {
    const { data } = await api.get('/bookings', { params });
    return { items: data.data, pageInfo: data.pageInfo };
  },
  async getShowGuests(showId, q = '') {
    const { data } = await api.get(`/bookings/show/${showId}`, { params: q ? { q } : {} });
    return data.data;
  },
  async addManualAttendee(payload) {
    const { data } = await api.post('/bookings/manual', payload);
    return data.data;
  },
  async cancelPass(bookingId) {
    const { data } = await api.put(`/bookings/${bookingId}/cancel`);
    return data.data;
  },
  async joinWaitlist(showId, ticketTypeId = null) {
    const { data } = await api.post('/waitlist', { show_id: showId, ticket_type_id: ticketTypeId });
    return data.data;
  },
  async getMyWaitlist() {
    const { data } = await api.get('/waitlist/mine');
    return data.data;
  },
  async getCheckinList(showId) {
    const { data } = await api.get(`/checkin/show/${showId}`);
    return data.data;
  },
  async markCheckin(bookingId, checkinState) {
    const { data } = await api.post('/checkin', {
      booking_id: bookingId,
      checkin_state: checkinState,
    });
    return data.data;
  },
  async checkinByCode(passCode, showId) {
    const { data } = await api.post('/checkin/by-code', {
      pass_code: passCode,
      showId,
    });
    return data.data;
  },
};
