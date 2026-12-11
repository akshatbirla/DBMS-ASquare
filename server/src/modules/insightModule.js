const express = require('express');
const { query } = require('../config/pool');
const requireAuth = require('../guards/requireAuth');
const requireRole = require('../guards/requireRole');
const wrapAsync = require('../helpers/wrapAsync');
const { buildCsv } = require('../helpers/csvBuild');
const {
  getOverviewInsights,
  getShowNumbers,
  getTicketSales,
  getPromoUsage,
  getCheckinNumbers,
  getMonthlyBookings,
  getTopShows,
  getTagWiseNumbers,
} = require('../domain/insightQueries');

const router = express.Router();

// GET /api/insights/public-stats
router.get(
  '/public-stats',
  wrapAsync(async (_req, res) => {
    const { rows } = await query(`
      SELECT
        (SELECT COUNT(*)::INT FROM shows WHERE show_status IN ('live', 'booking_open', 'booking_closed', 'happening', 'wrapped')) AS public_shows,
        (SELECT COUNT(*)::INT FROM shows WHERE show_status = 'booking_open') AS open_for_booking,
        (SELECT COUNT(*)::INT FROM bookings WHERE booking_state IN ('booked', 'checked_in')) AS passes_issued,
        (SELECT COUNT(*)::INT FROM tags) AS total_tags
    `);
    res.json({ ok: true, data: rows[0] });
  })
);

// GET /api/insights/crew-overview
router.get(
  '/crew-overview',
  requireAuth,
  requireRole('crew'),
  wrapAsync(async (req, res) => {
    const [showsRes, recentBookingsRes] = await Promise.all([
      query(
        `SELECT sbs.*, s.poster_url
         FROM show_crew sc
         INNER JOIN show_booking_summary sbs ON sbs.show_id = sc.show_id
         INNER JOIN shows s ON s.id = sc.show_id
         WHERE sc.crew_id = $1
         ORDER BY sbs.show_day ASC NULLS LAST`,
        [req.member.id]
      ),
      query(
        `SELECT gsd.booking_id, gsd.pass_code, gsd.display_name, gsd.headline, gsd.booking_state, gsd.booked_on
         FROM show_crew sc
         INNER JOIN guest_show_details gsd ON gsd.show_id = sc.show_id
         WHERE sc.crew_id = $1
         ORDER BY gsd.booked_on DESC
         LIMIT 8`,
        [req.member.id]
      ),
    ]);

    const assignedShows = showsRes.rows;
    const totalBookings = assignedShows.reduce((acc, s) => acc + (s.live_bookings || 0), 0);
    const totalCapacity = assignedShows.reduce((acc, s) => acc + (s.seat_limit || 0), 0);

    res.json({
      ok: true,
      data: {
        assignedCount: assignedShows.length,
        totalBookings,
        totalCapacity,
        assignedShows,
        recentBookings: recentBookingsRes.rows,
      },
    });
  })
);

router.get('/overview', requireAuth, requireRole('admin'), wrapAsync(async (_req, res) => {
  res.json({ ok: true, data: await getOverviewInsights() });
}));

router.get('/show-numbers', requireAuth, requireRole('admin'), wrapAsync(async (_req, res) => {
  res.json({ ok: true, data: await getShowNumbers() });
}));

router.get('/ticket-sales', requireAuth, requireRole('admin'), wrapAsync(async (_req, res) => {
  res.json({ ok: true, data: await getTicketSales() });
}));

router.get('/promo-usage', requireAuth, requireRole('admin'), wrapAsync(async (_req, res) => {
  res.json({ ok: true, data: await getPromoUsage() });
}));

router.get('/checkin', requireAuth, requireRole('admin'), wrapAsync(async (_req, res) => {
  res.json({ ok: true, data: await getCheckinNumbers() });
}));

router.get('/monthly-bookings', requireAuth, requireRole('admin'), wrapAsync(async (_req, res) => {
  res.json({ ok: true, data: await getMonthlyBookings() });
}));

router.get('/top-shows', requireAuth, requireRole('admin'), wrapAsync(async (_req, res) => {
  res.json({ ok: true, data: await getTopShows() });
}));

router.get('/tag-wise', requireAuth, requireRole('admin'), wrapAsync(async (_req, res) => {
  res.json({ ok: true, data: await getTagWiseNumbers() });
}));

// CSV Exports
router.get(
  '/export/shows.csv',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (_req, res) => {
    const rows = await getShowNumbers();
    const csv = buildCsv(
      [
        { key: 'show_id', label: 'Show ID' },
        { key: 'headline', label: 'Headline' },
        { key: 'tag_name', label: 'Tag' },
        { key: 'show_day', label: 'Show Day' },
        { key: 'show_status', label: 'Status' },
        { key: 'seat_limit', label: 'Seat Limit' },
        { key: 'live_bookings', label: 'Live Bookings' },
        { key: 'free_seats', label: 'Free Seats' },
        { key: 'fill_pct', label: 'Fill %' },
      ],
      rows
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="festora-shows.csv"');
    res.send(csv);
  })
);

router.get(
  '/export/bookings.csv',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (_req, res) => {
    const { rows } = await query('SELECT * FROM guest_show_details ORDER BY booked_on DESC');
    const csv = buildCsv(
      [
        { key: 'pass_code', label: 'Pass Code' },
        { key: 'display_name', label: 'Guest Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'stream', label: 'Stream' },
        { key: 'headline', label: 'Show' },
        { key: 'ticket_name', label: 'Ticket Type' },
        { key: 'booking_state', label: 'Booking State' },
        { key: 'pay_state', label: 'Pay State' },
        { key: 'booked_on', label: 'Booked On' },
      ],
      rows
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="festora-bookings.csv"');
    res.send(csv);
  })
);

router.get(
  '/export/orders.csv',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (_req, res) => {
    const { rows } = await query('SELECT * FROM order_summary ORDER BY created_at DESC');
    const csv = buildCsv(
      [
        { key: 'order_id', label: 'Order ID' },
        { key: 'display_name', label: 'Guest' },
        { key: 'email', label: 'Email' },
        { key: 'headline', label: 'Show' },
        { key: 'items_count', label: 'Items' },
        { key: 'subtotal', label: 'Subtotal' },
        { key: 'discount_amount', label: 'Discount' },
        { key: 'total_amount', label: 'Total' },
        { key: 'pay_state', label: 'Pay State' },
        { key: 'created_at', label: 'Created At' },
      ],
      rows
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="festora-orders.csv"');
    res.send(csv);
  })
);

router.get(
  '/export/attendees.csv',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (_req, res) => {
    const { rows } = await query(`
      SELECT gsd.pass_code, gsd.display_name, gsd.email, gsd.phone, gsd.stream,
             gsd.headline, gsd.ticket_name, gsd.booking_state, c.checkin_state, c.checked_at
      FROM guest_show_details gsd
      LEFT JOIN checkins c ON c.booking_id = gsd.booking_id
      ORDER BY gsd.headline ASC, gsd.display_name ASC
    `);
    const csv = buildCsv(
      [
        { key: 'pass_code', label: 'Pass Code' },
        { key: 'display_name', label: 'Attendee' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'stream', label: 'Stream' },
        { key: 'headline', label: 'Show' },
        { key: 'ticket_name', label: 'Ticket Tier' },
        { key: 'booking_state', label: 'Booking State' },
        { key: 'checkin_state', label: 'Check-in' },
        { key: 'checked_at', label: 'Checked At' },
      ],
      rows
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="festora-attendees.csv"');
    res.send(csv);
  })
);

module.exports = router;
