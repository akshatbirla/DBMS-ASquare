const express = require('express');
const { query } = require('../config/pool');
const requireAuth = require('../guards/requireAuth');
const requireRole = require('../guards/requireRole');
const wrapAsync = require('../helpers/wrapAsync');
const ApiFail = require('../helpers/ApiFail');
const { tagRules } = require('../checks/tagCheck');

const router = express.Router();

// GET /api/tags (public)
router.get(
  '/',
  wrapAsync(async (_req, res) => {
    const { rows } = await query(`
      SELECT t.id, t.tag_name, t.tag_note, t.tag_colour, t.created_at,
             COUNT(s.id)::INT AS show_count
      FROM tags t
      LEFT JOIN shows s ON s.tag_id = t.id
      GROUP BY t.id
      ORDER BY t.tag_name ASC
    `);
    res.json({ ok: true, data: rows });
  })
);

// POST /api/tags (admin)
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  tagRules,
  wrapAsync(async (req, res) => {
    const { tag_name, tag_note, tag_colour } = req.body;
    const dup = await query('SELECT id FROM tags WHERE LOWER(tag_name) = LOWER($1)', [tag_name]);
    if (dup.rows.length > 0) {
      throw new ApiFail(409, 'Tag name already exists');
    }

    const { rows } = await query(
      `INSERT INTO tags (tag_name, tag_note, tag_colour)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [tag_name, tag_note || null, tag_colour || '#FFB020']
    );
    res.status(201).json({ ok: true, data: rows[0] });
  })
);

// PUT /api/tags/:id (admin)
router.put(
  '/:id',
  requireAuth,
  requireRole('admin'),
  tagRules,
  wrapAsync(async (req, res) => {
    const { tag_name, tag_note, tag_colour } = req.body;
    const { rows } = await query(
      `UPDATE tags
       SET tag_name = $1, tag_note = $2, tag_colour = COALESCE($3, tag_colour)
       WHERE id = $4
       RETURNING *`,
      [tag_name, tag_note || null, tag_colour || null, req.params.id]
    );
    if (rows.length === 0) {
      throw new ApiFail(404, 'Tag not found');
    }
    res.json({ ok: true, data: rows[0] });
  })
);

// DELETE /api/tags/:id (admin — blocked if any show references it)
router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const check = await query('SELECT COUNT(*)::INT AS cnt FROM shows WHERE tag_id = $1', [req.params.id]);
    const inUse = check.rows[0].cnt;
    if (inUse > 0) {
      throw new ApiFail(400, `Tag is in use by ${inUse} show${inUse === 1 ? '' : 's'}, move them first`);
    }

    const { rowCount } = await query('DELETE FROM tags WHERE id = $1', [req.params.id]);
    if (rowCount === 0) {
      throw new ApiFail(404, 'Tag not found');
    }
    res.json({ ok: true, data: { deleted: req.params.id } });
  })
);

module.exports = router;
