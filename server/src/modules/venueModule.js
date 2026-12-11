const express = require('express');
const { body } = require('express-validator');
const { query } = require('../config/pool');
const requireAuth = require('../guards/requireAuth');
const requireRole = require('../guards/requireRole');
const wrapAsync = require('../helpers/wrapAsync');
const ApiFail = require('../helpers/ApiFail');
const { handleValidation } = require('../checks/authCheck');

const router = express.Router();

const venueRules = [
  body('venue_name').trim().notEmpty().withMessage('Venue name is required'),
  body('is_online').optional().isBoolean(),
  body('address').custom((val, { req }) => {
    if (!req.body.is_online && (!val || !String(val).trim())) {
      throw new Error('Offline venues must have an address');
    }
    return true;
  }),
  body('capacity').optional({ values: 'null' }).isInt({ min: 1 }),
  handleValidation,
];

// GET /api/venues (public list)
router.get(
  '/',
  wrapAsync(async (_req, res) => {
    const { rows } = await query(`
      SELECT v.*, COUNT(s.id)::INT AS show_count
      FROM venues v
      LEFT JOIN shows s ON s.venue_id = v.id
      GROUP BY v.id
      ORDER BY v.venue_name ASC
    `);
    res.json({ ok: true, data: rows });
  })
);

// POST /api/venues (admin)
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  venueRules,
  wrapAsync(async (req, res) => {
    const { venue_name, address, city, capacity, is_online, meeting_link } = req.body;
    const { rows } = await query(
      `INSERT INTO venues (venue_name, address, city, capacity, is_online, meeting_link, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        venue_name,
        is_online ? null : address,
        city || null,
        capacity ? Number(capacity) : null,
        Boolean(is_online),
        is_online ? meeting_link || null : null,
        req.member.id,
      ]
    );
    res.status(201).json({ ok: true, data: rows[0] });
  })
);

// PUT /api/venues/:id (admin)
router.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  venueRules,
  wrapAsync(async (req, res) => {
    const { venue_name, address, city, capacity, is_online, meeting_link } = req.body;
    const { rows } = await query(
      `UPDATE venues
       SET venue_name = $1,
           address = $2,
           city = $3,
           capacity = $4,
           is_online = $5,
           meeting_link = $6
       WHERE id = $7
       RETURNING *`,
      [
        venue_name,
        is_online ? null : address,
        city || null,
        capacity ? Number(capacity) : null,
        Boolean(is_online),
        is_online ? meeting_link || null : null,
        req.params.id,
      ]
    );
    if (rows.length === 0) {
      throw new ApiFail(404, 'Venue not found');
    }
    res.json({ ok: true, data: rows[0] });
  })
);

// DELETE /api/venues/:id (admin — blocked if shows reference it)
router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const check = await query('SELECT COUNT(*)::INT AS cnt FROM shows WHERE venue_id = $1', [
      req.params.id,
    ]);
    if (check.rows[0].cnt > 0) {
      throw new ApiFail(
        400,
        `Venue is in use by ${check.rows[0].cnt} show(s). Reassign them first.`
      );
    }
    const { rowCount } = await query('DELETE FROM venues WHERE id = $1', [req.params.id]);
    if (rowCount === 0) {
      throw new ApiFail(404, 'Venue not found');
    }
    res.json({ ok: true, data: { deleted: req.params.id } });
  })
);

module.exports = router;
