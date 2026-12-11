const { query } = require('../config/pool');

async function getOverviewInsights() {
  const [totalsRes, showsRes, ordersRes, upcomingRes, monthlyRes] = await Promise.all([
    query(`
      SELECT
        (SELECT COUNT(*)::INT FROM shows WHERE show_status != 'called_off') AS total_shows,
        (SELECT COUNT(*)::INT FROM shows WHERE show_status IN ('live', 'booking_open')) AS open_shows,
        (SELECT COUNT(*)::INT FROM bookings WHERE booking_state IN ('booked', 'checked_in')) AS active_bookings,
        (SELECT COUNT(*)::INT FROM members WHERE role = 'guest' AND is_active = TRUE) AS active_guests,
        (SELECT COALESCE(SUM(total_amount), 0)::NUMERIC(10,2) FROM orders WHERE pay_state IN ('paid', 'partially_refunded')) AS total_revenue,
        (SELECT COALESCE(ROUND(AVG(fill_pct), 1), 0) FROM show_booking_summary WHERE show_status != 'called_off') AS avg_fill_pct,
        (SELECT COALESCE(ROUND(AVG(turnout_pct), 1), 0) FROM show_checkin_summary WHERE total_bookings > 0) AS avg_turnout_pct
    `),
    query(`
      SELECT sbs.*, s.poster_url
      FROM show_booking_summary sbs
      INNER JOIN shows s ON s.id = sbs.show_id
      ORDER BY sbs.live_bookings DESC, sbs.show_day ASC NULLS LAST
      LIMIT 6
    `),
    query(`
      SELECT * FROM order_summary
      ORDER BY created_at DESC
      LIMIT 8
    `),
    query(`
      SELECT s.id, s.headline, s.place, s.show_status, t.tag_name, t.tag_colour,
             MIN(sd.show_day) AS show_day
      FROM shows s
      INNER JOIN tags t ON t.id = s.tag_id
      LEFT JOIN show_dates sd ON sd.show_id = s.id
      WHERE s.show_status != 'called_off'
      GROUP BY s.id, s.headline, s.place, s.show_status, t.tag_name, t.tag_colour
      HAVING MIN(sd.show_day) >= CURRENT_DATE
      ORDER BY MIN(sd.show_day) ASC
      LIMIT 7
    `),
    query('SELECT * FROM monthly_booking_stats'),
  ]);

  return {
    totals: totalsRes.rows[0],
    topShows: showsRes.rows,
    recentOrders: ordersRes.rows,
    upcomingShows: upcomingRes.rows,
    monthlyTrend: monthlyRes.rows,
  };
}

async function getShowNumbers() {
  const { rows } = await query('SELECT * FROM show_booking_summary ORDER BY show_day ASC NULLS LAST');
  return rows;
}

async function getTicketSales() {
  const { rows } = await query('SELECT * FROM ticket_sales_summary ORDER BY revenue DESC, sold_qty DESC');
  return rows;
}

async function getPromoUsage() {
  const { rows } = await query('SELECT * FROM promo_usage_summary ORDER BY times_used DESC, code ASC');
  return rows;
}

async function getCheckinNumbers() {
  const { rows } = await query('SELECT * FROM show_checkin_summary ORDER BY show_day DESC NULLS LAST');
  return rows;
}

async function getMonthlyBookings() {
  const { rows } = await query('SELECT * FROM monthly_booking_stats');
  return rows;
}

async function getTopShows() {
  const { rows } = await query(`
    SELECT sbs.*, s.poster_url
    FROM show_booking_summary sbs
    INNER JOIN shows s ON s.id = sbs.show_id
    ORDER BY sbs.live_bookings DESC, sbs.fill_pct DESC
    LIMIT 10
  `);
  return rows;
}

async function getTagWiseNumbers() {
  const { rows } = await query(`
    SELECT
      t.id AS tag_id,
      t.tag_name,
      t.tag_colour,
      COUNT(DISTINCT s.id)::INT AS total_shows,
      COUNT(b.id) FILTER (WHERE b.booking_state IN ('booked', 'checked_in'))::INT AS total_bookings,
      COALESCE(SUM(s.seat_limit), 0)::INT AS total_seats
    FROM tags t
    LEFT JOIN shows s ON s.tag_id = t.id
    LEFT JOIN bookings b ON b.show_id = s.id
    GROUP BY t.id, t.tag_name, t.tag_colour
    ORDER BY total_bookings DESC, t.tag_name ASC
  `);
  return rows;
}

module.exports = {
  getOverviewInsights,
  getShowNumbers,
  getTicketSales,
  getPromoUsage,
  getCheckinNumbers,
  getMonthlyBookings,
  getTopShows,
  getTagWiseNumbers,
};
