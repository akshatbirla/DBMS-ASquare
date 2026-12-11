const express = require('express');
const { body } = require('express-validator');
const { query } = require('../config/pool');
const requireAuth = require('../guards/requireAuth');
const requireRole = require('../guards/requireRole');
const wrapAsync = require('../helpers/wrapAsync');
const ApiFail = require('../helpers/ApiFail');
const { handleValidation } = require('../checks/authCheck');

const router = express.Router();

async function ensureAdminOrAssignedCrew(showId, member) {
  if (member.role === 'admin') return true;
  if (member.role === 'crew') {
    const { rows } = await query(
      'SELECT 1 FROM show_crew WHERE show_id = $1 AND crew_id = $2',
      [showId, member.id]
    );
    return rows.length > 0;
  }
  return false;
}

// GET /api/checkin/show/:showId
router.get(
  '/show/:showId',
  requireAuth,
  requireRole('admin', 'crew'),
  wrapAsync(async (req, res) => {
    const allowed = await ensureAdminOrAssignedCrew(req.params.showId, req.member);
    if (!allowed) throw new ApiFail(403, 'You are not assigned to this show');

    const { rows } = await query(
      `SELECT
         gsd.booking_id, gsd.pass_code, gsd.display_name, gsd.email,
         gsd.phone, gsd.stream, gsd.study_year, gsd.ticket_name,
         gsd.booking_state, gsd.pay_state,
         c.id AS checkin_id, c.checkin_state, c.checked_at
       FROM guest_show_details gsd
       LEFT JOIN checkins c ON c.booking_id = gsd.booking_id
       WHERE gsd.show_id = $1
         AND gsd.booking_state != 'cancelled'
       ORDER BY gsd.display_name ASC`,
      [req.params.showId]
    );

    const summaryRes = await query(
      'SELECT * FROM show_checkin_summary WHERE show_id = $1',
      [req.params.showId]
    );

    res.json({
      ok: true,
      data: {
        guests: rows,
        summary: summaryRes.rows[0] || {
          total_bookings: rows.length,
          in_count: 0,
          out_count: 0,
          turnout_pct: 0,
        },
      },
    });
  })
);

// POST /api/checkin/by-code (scanner-style pass_code check-in with duplicate prevention)
router.post(
  '/by-code',
  requireAuth,
  requireRole('admin', 'crew'),
  [
    body('pass_code').trim().notEmpty().withMessage('Pass code is required'),
    body('showId').isUUID().withMessage('Valid showId is required'),
    handleValidation,
  ],
  wrapAsync(async (req, res) => {
    const { pass_code: passCode, showId } = req.body;
    const allowed = await ensureAdminOrAssignedCrew(showId, req.member);
    if (!allowed) throw new ApiFail(403, 'You are not assigned to this show');

    const bRes = await query(
      `SELECT b.*, m.display_name, tt.ticket_name
       FROM bookings b
       INNER JOIN members m ON m.id = b.member_id
       LEFT JOIN ticket_types tt ON tt.id = b.ticket_type_id
       WHERE UPPER(b.pass_code) = UPPER($1)`,
      [passCode.trim()]
    );

    if (bRes.rows.length === 0) {
      throw new ApiFail(404, `No pass found with code "${passCode.trim().toUpperCase()}"`);
    }
    const booking = bRes.rows[0];
    if (booking.show_id !== showId) {
      throw new ApiFail(400, 'This pass belongs to a different show');
    }
    if (booking.booking_state === 'cancelled') {
      throw new ApiFail(400, 'This pass has been cancelled');
    }

    const existingCheckin = await query(
      'SELECT * FROM checkins WHERE booking_id = $1',
      [booking.id]
    );
    if (existingCheckin.rows.length > 0 && existingCheckin.rows[0].checkin_state === 'in') {
      return res.json({
        ok: true,
        data: {
          alreadyCheckedIn: true,
          display_name: booking.display_name,
          ticket_name: booking.ticket_name,
          pass_code: booking.pass_code,
          checked_at: existingCheckin.rows[0].checked_at,
        },
      });
    }

    const { rows } = await query(
      `INSERT INTO checkins (booking_id, checkin_state, checked_by, checked_at)
       VALUES ($1, 'in', $2, NOW())
       ON CONFLICT (booking_id)
       DO UPDATE SET checkin_state = 'in', checked_by = EXCLUDED.checked_by, checked_at = NOW()
       RETURNING *`,
      [booking.id, req.member.id]
    );
    await query(`UPDATE bookings SET booking_state = 'checked_in' WHERE id = $1`, [booking.id]);

    return res.json({
      ok: true,
      data: {
        alreadyCheckedIn: false,
        display_name: booking.display_name,
        ticket_name: booking.ticket_name,
        pass_code: booking.pass_code,
        checkin: rows[0],
      },
    });
  })
);

// POST /api/checkin
router.post(
  '/',
  requireAuth,
  requireRole('admin', 'crew'),
  [
    body('booking_id').isUUID().withMessage('Valid booking_id is required'),
    body('checkin_state').isIn(['in', 'out']).withMessage('checkin_state must be in or out'),
    handleValidation,
  ],
  wrapAsync(async (req, res) => {
    const { booking_id, checkin_state } = req.body;
    const bookingRes = await query('SELECT id, show_id, booking_state FROM bookings WHERE id = $1', [
      booking_id,
    ]);
    if (bookingRes.rows.length === 0) throw new ApiFail(404, 'Booking not found');
    const booking = bookingRes.rows[0];
    if (booking.booking_state === 'cancelled') {
      throw new ApiFail(400, 'Cannot check in a cancelled booking');
    }

    const allowed = await ensureAdminOrAssignedCrew(booking.show_id, req.member);
    if (!allowed) throw new ApiFail(403, 'You are not assigned to this show');

    const { rows } = await query(
      `INSERT INTO checkins (booking_id, checkin_state, checked_by, checked_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (booking_id)
       DO UPDATE SET checkin_state = EXCLUDED.checkin_state,
                     checked_by = EXCLUDED.checked_by,
                     checked_at = NOW()
       RETURNING *`,
      [booking_id, checkin_state, req.member.id]
    );

    const nextBookingState = checkin_state === 'in' ? 'checked_in' : 'no_show';
    await query('UPDATE bookings SET booking_state = $1 WHERE id = $2', [
      nextBookingState,
      booking_id,
    ]);

    res.json({ ok: true, data: rows[0] });
  })
);

// PUT /api/checkin/:id
router.put(
  '/:id',
  requireAuth,
  requireRole('admin', 'crew'),
  [
    body('checkin_state').isIn(['in', 'out']).withMessage('checkin_state must be in or out'),
    handleValidation,
  ],
  wrapAsync(async (req, res) => {
    const { rows: existing } = await query(
      `SELECT c.*, b.show_id FROM checkins c
       INNER JOIN bookings b ON b.id = c.booking_id WHERE c.id = $1`,
      [req.params.id]
    );
    if (existing.length === 0) throw new ApiFail(404, 'Check-in record not found');

    const allowed = await ensureAdminOrAssignedCrew(existing[0].show_id, req.member);
    if (!allowed) throw new ApiFail(403, 'You are not assigned to this show');

    const { checkin_state } = req.body;
    const { rows } = await query(
      `UPDATE checkins SET checkin_state = $1, checked_by = $2, checked_at = NOW()
       WHERE id = $3 RETURNING *`,
      [checkin_state, req.member.id, req.params.id]
    );
    const nextBookingState = checkin_state === 'in' ? 'checked_in' : 'no_show';
    await query('UPDATE bookings SET booking_state = $1 WHERE id = $2', [
      nextBookingState,
      existing[0].booking_id,
    ]);

    res.json({ ok: true, data: rows[0] });
  })
);

module.exports = router;
