const express = require('express');
const { body } = require('express-validator');
const { query } = require('../config/pool');
const requireAuth = require('../guards/requireAuth');
const requireRole = require('../guards/requireRole');
const wrapAsync = require('../helpers/wrapAsync');
const ApiFail = require('../helpers/ApiFail');
const { handleValidation } = require('../checks/authCheck');

const router = express.Router();

// GET /api/organizers/mine (admin or crew)
router.get(
  '/mine',
  requireAuth,
  requireRole('admin', 'crew'),
  wrapAsync(async (req, res) => {
    const { rows } = await query(
      `SELECT * FROM organizers WHERE owner_id = $1 ORDER BY created_at ASC LIMIT 1`,
      [req.member.id]
    );
    if (rows.length === 0) {
      const fallback = await query(`SELECT * FROM organizers ORDER BY created_at ASC LIMIT 1`);
      return res.json({ ok: true, data: fallback.rows[0] || null });
    }
    return res.json({ ok: true, data: rows[0] });
  })
);

// PUT /api/organizers/mine (admin or crew)
router.put(
  '/mine',
  requireAuth,
  requireRole('admin', 'crew'),
  [
    body('org_name').trim().notEmpty().withMessage('Organizer name is required'),
    body('slug')
      .trim()
      .matches(/^[a-z0-9-]+$/)
      .withMessage('Slug must contain lowercase letters, numbers, or hyphens'),
    handleValidation,
  ],
  wrapAsync(async (req, res) => {
    const { org_name, slug, bio, logo_url } = req.body;
    const existing = await query('SELECT * FROM organizers WHERE owner_id = $1 LIMIT 1', [
      req.member.id,
    ]);

    if (existing.rows.length === 0) {
      const ins = await query(
        `INSERT INTO organizers (owner_id, org_name, slug, bio, logo_url)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [req.member.id, org_name, slug, bio || null, logo_url || null]
      );
      return res.status(201).json({ ok: true, data: ins.rows[0] });
    }

    const upd = await query(
      `UPDATE organizers
       SET org_name = $1, slug = $2, bio = $3, logo_url = $4
       WHERE id = $5
       RETURNING *`,
      [org_name, slug, bio || null, logo_url || null, existing.rows[0].id]
    );
    return res.json({ ok: true, data: upd.rows[0] });
  })
);

// GET /api/organizers/:slug (public organizer page + live shows)
router.get(
  '/:slug',
  wrapAsync(async (req, res) => {
    const orgRes = await query('SELECT * FROM organizers WHERE slug = $1', [req.params.slug]);
    if (orgRes.rows.length === 0) {
      throw new ApiFail(404, 'Organizer not found');
    }
    const organizer = orgRes.rows[0];

    const showsRes = await query(
      `SELECT s.*, t.tag_name, t.tag_colour,
              get_free_seats(s.id) AS free_seats,
              (SELECT MIN(sd.show_day) FROM show_dates sd WHERE sd.show_id = s.id) AS show_day
       FROM shows s
       INNER JOIN tags t ON t.id = s.tag_id
       WHERE s.organizer_id = $1
         AND s.show_status IN ('live', 'booking_open', 'booking_closed', 'happening', 'wrapped')
       ORDER BY show_day ASC NULLS LAST`,
      [organizer.id]
    );

    res.json({
      ok: true,
      data: {
        organizer,
        shows: showsRes.rows,
      },
    });
  })
);

module.exports = router;
