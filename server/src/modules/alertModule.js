const express = require('express');
const { query } = require('../config/pool');
const requireAuth = require('../guards/requireAuth');
const wrapAsync = require('../helpers/wrapAsync');

const router = express.Router();

// GET /api/alerts/mine
router.get(
  '/mine',
  requireAuth,
  wrapAsync(async (req, res) => {
    const { rows } = await query(
      `SELECT id, heading, body, seen, created_at
       FROM alerts
       WHERE member_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.member.id]
    );
    const unreadCount = rows.filter((r) => !r.seen).length;
    res.json({ ok: true, data: { alerts: rows, unreadCount } });
  })
);

// PUT /api/alerts/seen-all
router.put(
  '/seen-all',
  requireAuth,
  wrapAsync(async (req, res) => {
    await query('UPDATE alerts SET seen = TRUE WHERE member_id = $1 AND seen = FALSE', [
      req.member.id,
    ]);
    res.json({ ok: true, data: { updated: true } });
  })
);

// PUT /api/alerts/:id/seen
router.put(
  '/:id/seen',
  requireAuth,
  wrapAsync(async (req, res) => {
    await query('UPDATE alerts SET seen = TRUE WHERE id = $1 AND member_id = $2', [
      req.params.id,
      req.member.id,
    ]);
    res.json({ ok: true, data: { updated: true } });
  })
);

module.exports = router;
