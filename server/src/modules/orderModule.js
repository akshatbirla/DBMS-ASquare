const express = require('express');
const { query } = require('../config/pool');
const requireAuth = require('../guards/requireAuth');
const requireRole = require('../guards/requireRole');
const wrapAsync = require('../helpers/wrapAsync');
const ApiFail = require('../helpers/ApiFail');
const { refundRules } = require('../checks/checkoutCheck');
const { refundOrderTransaction } = require('../domain/checkoutTransaction');

const router = express.Router();

// GET /api/orders/mine (signed-in member)
router.get(
  '/mine',
  requireAuth,
  wrapAsync(async (req, res) => {
    const { rows } = await query(
      `SELECT os.*, p.code AS promo_code
       FROM order_summary os
       LEFT JOIN orders o ON o.id = os.order_id
       LEFT JOIN promo_codes p ON p.id = o.promo_id
       WHERE os.member_id = $1
       ORDER BY os.created_at DESC`,
      [req.member.id]
    );
    res.json({ ok: true, data: rows });
  })
);

// GET /api/orders (admin — all orders with filters)
router.get(
  '/',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 100);
    const offset = (page - 1) * limit;
    const payState = (req.query.payState || '').trim();
    const showId = (req.query.showId || '').trim();
    const q = (req.query.q || '').trim();

    const conditions = [];
    const params = [];

    if (payState) {
      params.push(payState);
      conditions.push(`pay_state = $${params.length}`);
    }
    if (showId) {
      params.push(showId);
      conditions.push(`show_id = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      conditions.push(`(display_name ILIKE $${params.length} OR email ILIKE $${params.length} OR headline ILIKE $${params.length})`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRes = await query(`SELECT COUNT(*)::INT AS total FROM order_summary ${where}`, params);
    const total = countRes.rows[0].total;

    const listParams = [...params, limit, offset];
    const { rows } = await query(
      `SELECT * FROM order_summary ${where} ORDER BY created_at DESC LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    res.json({
      ok: true,
      data: rows,
      pageInfo: { page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) },
    });
  })
);

// GET /api/orders/:id (owner, admin, or assigned crew)
router.get(
  '/:id',
  requireAuth,
  wrapAsync(async (req, res) => {
    const oRes = await query('SELECT * FROM order_summary WHERE order_id = $1', [req.params.id]);
    if (oRes.rows.length === 0) throw new ApiFail(404, 'Order not found');
    const order = oRes.rows[0];

    if (req.member.role !== 'admin' && order.member_id !== req.member.id) {
      if (req.member.role === 'crew') {
        const crewCheck = await query(
          'SELECT 1 FROM show_crew WHERE show_id = $1 AND crew_id = $2',
          [order.show_id, req.member.id]
        );
        if (crewCheck.rows.length === 0) throw new ApiFail(403, 'Forbidden');
      } else {
        throw new ApiFail(403, 'Forbidden');
      }
    }

    const [itemsRes, bookingsRes, refundsRes] = await Promise.all([
      query(
        `SELECT oi.*, tt.ticket_name, tt.ticket_kind
         FROM order_items oi
         INNER JOIN ticket_types tt ON tt.id = oi.ticket_type_id
         WHERE oi.order_id = $1`,
        [req.params.id]
      ),
      query('SELECT id, pass_code, booking_state, pay_state FROM bookings WHERE order_id = $1', [
        req.params.id,
      ]),
      query('SELECT * FROM refunds WHERE order_id = $1 ORDER BY created_at DESC', [req.params.id]),
    ]);

    res.json({
      ok: true,
      data: {
        ...order,
        items: itemsRes.rows,
        bookings: bookingsRes.rows,
        refunds: refundsRes.rows,
      },
    });
  })
);

// PUT /api/orders/:id/mark-paid (admin)
router.put(
  '/:id/mark-paid',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const { rows } = await query(
      `UPDATE orders SET pay_state = 'paid' WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    if (rows.length === 0) throw new ApiFail(404, 'Order not found');
    await query(`UPDATE bookings SET pay_state = 'paid' WHERE order_id = $1 AND booking_state != 'cancelled'`, [
      req.params.id,
    ]);
    res.json({ ok: true, data: rows[0] });
  })
);

// PUT /api/orders/:id/refund (admin)
router.put(
  '/:id/refund',
  requireAuth,
  requireRole('admin'),
  refundRules,
  wrapAsync(async (req, res) => {
    const result = await refundOrderTransaction(req.params.id, req.member.id, req.body);
    res.json({ ok: true, data: result });
  })
);

module.exports = router;
