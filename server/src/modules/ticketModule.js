const express = require('express');
const { body } = require('express-validator');
const { query } = require('../config/pool');
const requireAuth = require('../guards/requireAuth');
const requireRole = require('../guards/requireRole');
const wrapAsync = require('../helpers/wrapAsync');
const ApiFail = require('../helpers/ApiFail');
const { handleValidation } = require('../checks/authCheck');

const router = express.Router();

// --- TICKET TYPES ---
router.get(
  '/shows/:id/tickets',
  wrapAsync(async (req, res) => {
    const { rows } = await query(
      `SELECT tt.*, get_ticket_remaining(tt.id) AS remaining
       FROM ticket_types tt
       WHERE tt.show_id = $1
       ORDER BY tt.sort_order ASC, tt.price ASC`,
      [req.params.id]
    );
    res.json({ ok: true, data: rows });
  })
);

router.post(
  '/shows/:id/tickets',
  requireAuth,
  requireRole('admin'),
  [
    body('ticket_name').trim().notEmpty().withMessage('Ticket name is required'),
    body('ticket_kind').isIn(['free', 'paid', 'donation', 'tiered']),
    body('price').isFloat({ min: 0 }),
    handleValidation,
  ],
  wrapAsync(async (req, res) => {
    const {
      ticket_name,
      ticket_kind,
      price,
      min_donation,
      max_donation,
      quantity_limit,
      per_order_limit,
      sale_start,
      sale_end,
      is_hidden,
      unlock_promo_id,
      sort_order,
    } = req.body;

    const { rows } = await query(
      `INSERT INTO ticket_types (
         show_id, ticket_name, ticket_kind, price, min_donation, max_donation,
         quantity_limit, per_order_limit, sale_start, sale_end, is_hidden, unlock_promo_id, sort_order
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [
        req.params.id,
        ticket_name,
        ticket_kind,
        ticket_kind === 'free' ? 0 : Number(price || 0),
        min_donation !== undefined && min_donation !== '' ? Number(min_donation) : null,
        max_donation !== undefined && max_donation !== '' ? Number(max_donation) : null,
        quantity_limit ? Number(quantity_limit) : null,
        per_order_limit ? Number(per_order_limit) : 10,
        sale_start || null,
        sale_end || null,
        Boolean(is_hidden),
        unlock_promo_id || null,
        Number(sort_order || 0),
      ]
    );
    res.status(201).json({ ok: true, data: rows[0] });
  })
);

router.put(
  '/tickets/:id',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const cur = await query('SELECT * FROM ticket_types WHERE id = $1', [req.params.id]);
    if (cur.rows.length === 0) throw new ApiFail(404, 'Ticket type not found');
    const c = cur.rows[0];

    const { rows } = await query(
      `UPDATE ticket_types
       SET ticket_name = $1, ticket_kind = $2, price = $3, quantity_limit = $4,
           per_order_limit = $5, is_hidden = $6, unlock_promo_id = $7
       WHERE id = $8
       RETURNING *`,
      [
        req.body.ticket_name ?? c.ticket_name,
        req.body.ticket_kind ?? c.ticket_kind,
        req.body.price !== undefined ? Number(req.body.price) : c.price,
        req.body.quantity_limit !== undefined
          ? req.body.quantity_limit
            ? Number(req.body.quantity_limit)
            : null
          : c.quantity_limit,
        req.body.per_order_limit !== undefined ? Number(req.body.per_order_limit) : c.per_order_limit,
        req.body.is_hidden !== undefined ? Boolean(req.body.is_hidden) : c.is_hidden,
        req.body.unlock_promo_id !== undefined ? req.body.unlock_promo_id || null : c.unlock_promo_id,
        req.params.id,
      ]
    );
    res.json({ ok: true, data: rows[0] });
  })
);

router.delete(
  '/tickets/:id',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const check = await query('SELECT COUNT(*)::INT AS cnt FROM order_items WHERE ticket_type_id = $1', [
      req.params.id,
    ]);
    if (check.rows[0].cnt > 0) {
      throw new ApiFail(400, 'Ticket type has existing orders and cannot be deleted');
    }
    const { rowCount } = await query('DELETE FROM ticket_types WHERE id = $1', [req.params.id]);
    if (rowCount === 0) throw new ApiFail(404, 'Ticket type not found');
    res.json({ ok: true, data: { deleted: req.params.id } });
  })
);

// --- ADDONS ---
router.get(
  '/shows/:id/addons',
  wrapAsync(async (req, res) => {
    const { rows } = await query(
      'SELECT * FROM addons WHERE show_id = $1 ORDER BY addon_price ASC',
      [req.params.id]
    );
    res.json({ ok: true, data: rows });
  })
);

router.post(
  '/shows/:id/addons',
  requireAuth,
  requireRole('admin'),
  [
    body('addon_name').trim().notEmpty().withMessage('Add-on name is required'),
    body('addon_price').isFloat({ min: 0 }),
    handleValidation,
  ],
  wrapAsync(async (req, res) => {
    const { addon_name, addon_price, stock_limit } = req.body;
    const { rows } = await query(
      `INSERT INTO addons (show_id, addon_name, addon_price, stock_limit)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [
        req.params.id,
        addon_name,
        Number(addon_price),
        stock_limit !== undefined && stock_limit !== '' ? Number(stock_limit) : null,
      ]
    );
    res.status(201).json({ ok: true, data: rows[0] });
  })
);

router.put(
  '/addons/:id',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const { addon_name, addon_price, stock_limit } = req.body;
    const { rows } = await query(
      `UPDATE addons
       SET addon_name = COALESCE($1, addon_name),
           addon_price = COALESCE($2, addon_price),
           stock_limit = $3
       WHERE id = $4 RETURNING *`,
      [addon_name || null, addon_price !== undefined ? Number(addon_price) : null, stock_limit ?? null, req.params.id]
    );
    if (rows.length === 0) throw new ApiFail(404, 'Add-on not found');
    res.json({ ok: true, data: rows[0] });
  })
);

router.delete(
  '/addons/:id',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const check = await query('SELECT COUNT(*)::INT AS cnt FROM booking_addons WHERE addon_id = $1', [
      req.params.id,
    ]);
    if (check.rows[0].cnt > 0) {
      throw new ApiFail(400, 'Add-on has existing bookings and cannot be deleted');
    }
    const { rowCount } = await query('DELETE FROM addons WHERE id = $1', [req.params.id]);
    if (rowCount === 0) throw new ApiFail(404, 'Add-on not found');
    res.json({ ok: true, data: { deleted: req.params.id } });
  })
);

// --- REGISTRATION QUESTIONS ---
router.get(
  '/shows/:id/questions',
  wrapAsync(async (req, res) => {
    const { rows } = await query(
      'SELECT * FROM registration_questions WHERE show_id = $1 ORDER BY sort_order ASC',
      [req.params.id]
    );
    res.json({ ok: true, data: rows });
  })
);

router.post(
  '/shows/:id/questions',
  requireAuth,
  requireRole('admin'),
  [
    body('question_text').trim().notEmpty().withMessage('Question text is required'),
    body('question_kind').isIn(['text', 'single_choice', 'yes_no']),
    handleValidation,
  ],
  wrapAsync(async (req, res) => {
    const { question_text, question_kind, choices, is_required, sort_order } = req.body;
    const { rows } = await query(
      `INSERT INTO registration_questions (show_id, question_text, question_kind, choices, is_required, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.params.id, question_text, question_kind, choices || null, Boolean(is_required), Number(sort_order || 0)]
    );
    res.status(201).json({ ok: true, data: rows[0] });
  })
);

router.put(
  '/questions/:id',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const { question_text, question_kind, choices, is_required } = req.body;
    const { rows } = await query(
      `UPDATE registration_questions
       SET question_text = COALESCE($1, question_text),
           question_kind = COALESCE($2, question_kind),
           choices = $3,
           is_required = COALESCE($4, is_required)
       WHERE id = $5 RETURNING *`,
      [question_text || null, question_kind || null, choices || null, is_required, req.params.id]
    );
    if (rows.length === 0) throw new ApiFail(404, 'Question not found');
    res.json({ ok: true, data: rows[0] });
  })
);

router.delete(
  '/questions/:id',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const { rowCount } = await query('DELETE FROM registration_questions WHERE id = $1', [
      req.params.id,
    ]);
    if (rowCount === 0) throw new ApiFail(404, 'Question not found');
    res.json({ ok: true, data: { deleted: req.params.id } });
  })
);

module.exports = router;
