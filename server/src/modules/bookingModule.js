const express = require('express');
const bcrypt = require('bcryptjs');
const { body } = require('express-validator');
const { query, getClient } = require('../config/pool');
const requireAuth = require('../guards/requireAuth');
const requireRole = require('../guards/requireRole');
const wrapAsync = require('../helpers/wrapAsync');
const ApiFail = require('../helpers/ApiFail');
const { handleValidation } = require('../checks/authCheck');
const { manualBookingRules } = require('../checks/checkoutCheck');
const {
  cancelBookingTransaction,
  generatePassCode,
} = require('../domain/checkoutTransaction');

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

// GET /api/bookings (admin)
router.get(
  '/',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 100);
    const offset = (page - 1) * limit;
    const showId = (req.query.showId || '').trim();
    const state = (req.query.state || '').trim();
    const q = (req.query.q || '').trim();

    const conditions = [];
    const params = [];

    if (showId) {
      params.push(showId);
      conditions.push(`gsd.show_id = $${params.length}`);
    }
    if (state) {
      params.push(state);
      conditions.push(`gsd.booking_state = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      conditions.push(
        `(gsd.display_name ILIKE $${params.length} OR gsd.email ILIKE $${params.length} OR gsd.pass_code ILIKE $${params.length} OR gsd.headline ILIKE $${params.length})`
      );
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await query(
      `SELECT COUNT(*)::INT AS total FROM guest_show_details gsd ${where}`,
      params
    );
    const total = countRes.rows[0].total;

    const listParams = [...params, limit, offset];
    const { rows } = await query(
      `SELECT gsd.* FROM guest_show_details gsd
       ${where}
       ORDER BY gsd.booked_on DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    res.json({
      ok: true,
      data: rows,
      pageInfo: { page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) },
    });
  })
);

// GET /api/bookings/mine
router.get(
  '/mine',
  requireAuth,
  wrapAsync(async (req, res) => {
    const { rows } = await query(
      `SELECT
         b.id, b.pass_code, b.booked_on, b.booking_state, b.pay_state, b.order_id,
         s.id AS show_id, s.headline, s.place, s.ticket_price, s.poster_url, s.show_status, s.booking_cutoff,
         (SELECT MIN(sd.show_day) FROM show_dates sd WHERE sd.show_id = s.id) AS show_day,
         (SELECT sd.gates_open FROM show_dates sd WHERE sd.show_id = s.id ORDER BY sd.show_day ASC LIMIT 1) AS gates_open,
         t.tag_name, t.tag_colour,
         tt.ticket_name, tt.ticket_kind
       FROM bookings b
       INNER JOIN shows s ON s.id = b.show_id
       INNER JOIN tags t ON t.id = s.tag_id
       LEFT JOIN ticket_types tt ON tt.id = b.ticket_type_id
       WHERE b.member_id = $1
       ORDER BY show_day ASC NULLS LAST, b.booked_on DESC`,
      [req.member.id]
    );
    res.json({ ok: true, data: rows });
  })
);

// GET /api/bookings/show/:showId (admin or assigned crew)
router.get(
  '/show/:showId',
  requireAuth,
  requireRole('admin', 'crew'),
  wrapAsync(async (req, res) => {
    const allowed = await ensureAdminOrAssignedCrew(req.params.showId, req.member);
    if (!allowed) throw new ApiFail(403, 'You are not assigned to this show');

    const q = (req.query.q || '').trim();
    const params = [req.params.showId];
    let filter = '';
    if (q) {
      params.push(`%${q}%`);
      filter = `AND (display_name ILIKE $2 OR email ILIKE $2 OR pass_code ILIKE $2)`;
    }

    const { rows } = await query(
      `SELECT * FROM get_guests_for_show($1) WHERE TRUE ${filter}`,
      params
    );
    res.json({ ok: true, data: rows });
  })
);

// POST /api/bookings/manual (admin or assigned crew — manually add attendee)
router.post(
  '/manual',
  requireAuth,
  requireRole('admin', 'crew'),
  manualBookingRules,
  wrapAsync(async (req, res) => {
    const { show_id: showId, display_name: displayName, email, ticket_type_id: ticketTypeId } =
      req.body;

    const allowed = await ensureAdminOrAssignedCrew(showId, req.member);
    if (!allowed) throw new ApiFail(403, 'You are not assigned to this show');

    const client = await getClient();
    try {
      await client.query('BEGIN');
      const showRes = await client.query('SELECT * FROM shows WHERE id = $1 FOR UPDATE', [showId]);
      if (showRes.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new ApiFail(404, 'Show not found');
      }
      const freeRes = await client.query('SELECT get_free_seats($1) AS free', [showId]);
      if ((freeRes.rows[0]?.free ?? 0) <= 0) {
        await client.query('ROLLBACK');
        throw new ApiFail(400, 'Show is sold out');
      }

      // Find or create guest member
      let memberRes = await client.query('SELECT * FROM members WHERE email = $1', [email]);
      let targetMember;
      if (memberRes.rows.length === 0) {
        const tempHash = await bcrypt.hash('Festora@2026', 10);
        const created = await client.query(
          `INSERT INTO members (display_name, email, pass_hash, role)
           VALUES ($1, $2, $3, 'guest') RETURNING *`,
          [displayName, email, tempHash]
        );
        targetMember = created.rows[0];
      } else {
        targetMember = memberRes.rows[0];
      }

      let resolvedTicketId = ticketTypeId || null;
      if (!resolvedTicketId) {
        const ttRes = await client.query(
          'SELECT id FROM ticket_types WHERE show_id = $1 ORDER BY sort_order ASC LIMIT 1',
          [showId]
        );
        resolvedTicketId = ttRes.rows[0]?.id || null;
      }

      const passCode = generatePassCode();
      const bRes = await client.query(
        `INSERT INTO bookings (member_id, show_id, ticket_type_id, pass_code, booking_state, pay_state)
         VALUES ($1, $2, $3, $4, 'booked', 'free')
         RETURNING *`,
        [targetMember.id, showId, resolvedTicketId, passCode]
      );

      await client.query('COMMIT');
      res.status(201).json({ ok: true, data: { booking: bRes.rows[0], member: targetMember } });
    } catch (err) {
      await client.query('ROLLBACK');
      if (err.code === '23505') {
        throw new ApiFail(409, 'This guest already holds a pass for this ticket type');
      }
      throw err;
    } finally {
      client.release();
    }
  })
);

// PUT /api/bookings/:id/cancel
router.put(
  '/:id/cancel',
  requireAuth,
  wrapAsync(async (req, res) => {
    const updated = await cancelBookingTransaction(req.params.id, req.member);
    res.json({ ok: true, data: updated });
  })
);

// POST /api/waitlist (guest joins waitlist for sold-out show)
router.post(
  '/waitlist',
  requireAuth,
  requireRole('guest'),
  [body('show_id').isUUID().withMessage('Valid show_id is required'), handleValidation],
  wrapAsync(async (req, res) => {
    const { show_id, ticket_type_id } = req.body;
    const { rows } = await query(
      `INSERT INTO waitlist_entries (member_id, show_id, ticket_type_id, wait_state)
       VALUES ($1, $2, $3, 'waiting')
       ON CONFLICT (member_id, show_id)
       DO UPDATE SET wait_state = 'waiting', joined_at = NOW()
       RETURNING *`,
      [req.member.id, show_id, ticket_type_id || null]
    );
    res.status(201).json({ ok: true, data: rows[0] });
  })
);

// GET /api/waitlist/mine
router.get(
  '/waitlist/mine',
  requireAuth,
  wrapAsync(async (req, res) => {
    const { rows } = await query(
      `SELECT w.*, s.headline, s.show_status, tt.ticket_name
       FROM waitlist_entries w
       INNER JOIN shows s ON s.id = w.show_id
       LEFT JOIN ticket_types tt ON tt.id = w.ticket_type_id
       WHERE w.member_id = $1
       ORDER BY w.joined_at DESC`,
      [req.member.id]
    );
    res.json({ ok: true, data: rows });
  })
);

// GET /api/bookings/:id
router.get(
  '/:id',
  requireAuth,
  wrapAsync(async (req, res) => {
    const { rows } = await query(
      `SELECT gsd.*, s.poster_url, s.ticket_price, s.show_status
       FROM guest_show_details gsd
       INNER JOIN shows s ON s.id = gsd.show_id
       WHERE gsd.booking_id = $1`,
      [req.params.id]
    );
    if (rows.length === 0) throw new ApiFail(404, 'Booking not found');
    const row = rows[0];
    const isOwner = row.member_id === req.member.id;
    const isAdminOrCrew = await ensureAdminOrAssignedCrew(row.show_id, req.member);
    if (!isOwner && !isAdminOrCrew) throw new ApiFail(403, 'Forbidden');
    res.json({ ok: true, data: row });
  })
);

module.exports = router;
