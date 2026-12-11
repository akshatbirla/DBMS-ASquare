const express = require('express');
const { body } = require('express-validator');
const { query } = require('../config/pool');
const requireAuth = require('../guards/requireAuth');
const requireRole = require('../guards/requireRole');
const wrapAsync = require('../helpers/wrapAsync');
const ApiFail = require('../helpers/ApiFail');
const { handleValidation } = require('../checks/authCheck');

const router = express.Router();

// GET /api/promos (admin)
router.get(
  '/',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (_req, res) => {
    const { rows } = await query(`
      SELECT p.*, s.headline AS show_headline
      FROM promo_codes p
      LEFT JOIN shows s ON s.id = p.show_id
      ORDER BY p.created_at DESC
    `);
    res.json({ ok: true, data: rows });
  })
);

// POST /api/promos (admin)
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  [
    body('code').trim().notEmpty().withMessage('Promo code is required'),
    body('discount_kind').isIn(['percent', 'flat']),
    body('discount_value').isFloat({ gt: 0 }),
    handleValidation,
  ],
  wrapAsync(async (req, res) => {
    const { code, show_id, discount_kind, discount_value, usage_limit, expires_at, is_active } =
      req.body;
    if (discount_kind === 'percent' && Number(discount_value) > 100) {
      throw new ApiFail(400, 'Percentage discount cannot exceed 100%');
    }

    const dup = await query('SELECT id FROM promo_codes WHERE UPPER(code) = UPPER($1)', [code]);
    if (dup.rows.length > 0) throw new ApiFail(409, 'Promo code already exists');

    const { rows } = await query(
      `INSERT INTO promo_codes (show_id, code, discount_kind, discount_value, usage_limit, expires_at, is_active)
       VALUES ($1, UPPER($2), $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        show_id || null,
        code.trim(),
        discount_kind,
        Number(discount_value),
        usage_limit ? Number(usage_limit) : null,
        expires_at || null,
        is_active !== undefined ? Boolean(is_requiredOrActive(is_active)) : true,
      ]
    );
    res.status(201).json({ ok: true, data: rows[0] });
  })
);

function is_requiredOrActive(v) {
  return v;
}

// PUT /api/promos/:id (admin)
router.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const { is_active, usage_limit, expires_at, discount_value } = req.body;
    const { rows } = await query(
      `UPDATE promo_codes
       SET is_active = COALESCE($1, is_active),
           usage_limit = COALESCE($2, usage_limit),
           expires_at = COALESCE($3, expires_at),
           discount_value = COALESCE($4, discount_value)
       WHERE id = $5
       RETURNING *`,
      [
        is_active !== undefined ? Boolean(is_active) : null,
        usage_limit !== undefined ? Number(usage_limit) : null,
        expires_at || null,
        discount_value !== undefined ? Number(discount_value) : null,
        req.params.id,
      ]
    );
    if (rows.length === 0) throw new ApiFail(404, 'Promo code not found');
    res.json({ ok: true, data: rows[0] });
  })
);

// DELETE /api/promos/:id (admin)
router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const { rowCount } = await query('DELETE FROM promo_codes WHERE id = $1', [req.params.id]);
    if (rowCount === 0) throw new ApiFail(404, 'Promo code not found');
    res.json({ ok: true, data: { deleted: req.params.id } });
  })
);

// POST /api/promos/validate (public/guest — validates code + returns any unlocked hidden ticket)
router.post(
  '/validate',
  [
    body('code').trim().notEmpty().withMessage('Promo code is required'),
    body('showId').isUUID().withMessage('Valid showId is required'),
    handleValidation,
  ],
  wrapAsync(async (req, res) => {
    const { code, showId } = req.body;
    const { rows } = await query('SELECT * FROM validate_promo($1, $2)', [code.trim(), showId]);
    const result = rows[0];
    if (!result || !result.is_valid) {
      throw new ApiFail(400, result?.reason || 'Invalid promo code');
    }

    const unlockedRes = await query(
      `SELECT tt.*, get_ticket_remaining(tt.id) AS remaining
       FROM ticket_types tt
       WHERE tt.show_id = $1 AND tt.unlock_promo_id = $2`,
      [showId, result.promo_id]
    );

    res.json({
      ok: true,
      data: {
        ...result,
        code: code.trim().toUpperCase(),
        unlockedTickets: unlockedRes.rows,
      },
    });
  })
);

module.exports = router;
