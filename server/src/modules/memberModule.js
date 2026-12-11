const express = require('express');
const bcrypt = require('bcryptjs');
const { query } = require('../config/pool');
const requireAuth = require('../guards/requireAuth');
const requireRole = require('../guards/requireRole');
const wrapAsync = require('../helpers/wrapAsync');
const ApiFail = require('../helpers/ApiFail');
const { createMemberRules, updateMemberRules } = require('../checks/authCheck');

const router = express.Router();

// GET /api/members (admin only) — ?q=&role=&page=&limit=12
router.get(
  '/',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 100);
    const offset = (page - 1) * limit;
    const q = (req.query.q || '').trim();
    const role = (req.query.role || '').trim();

    const conditions = [];
    const params = [];

    if (q) {
      params.push(`%${q}%`);
      conditions.push(`(display_name ILIKE $${params.length} OR email ILIKE $${params.length} OR COALESCE(stream,'') ILIKE $${params.length})`);
    }
    if (role && ['admin', 'crew', 'guest'].includes(role)) {
      params.push(role);
      conditions.push(`role = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await query(
      `SELECT COUNT(*)::INT AS total FROM members ${whereClause}`,
      params
    );
    const total = countRes.rows[0].total;

    const listParams = [...params, limit, offset];
    const { rows } = await query(
      `SELECT id, display_name, email, phone, college, stream, study_year, role, is_active, created_at
       FROM members
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    res.json({
      ok: true,
      data: rows,
      pageInfo: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    });
  })
);

// GET /api/members/:id (admin or self)
router.get(
  '/:id',
  requireAuth,
  wrapAsync(async (req, res) => {
    if (req.member.role !== 'admin' && req.member.id !== req.params.id) {
      throw new ApiFail(403, 'Forbidden');
    }
    const { rows } = await query(
      `SELECT id, display_name, email, phone, college, stream, study_year, role, is_active, created_at
       FROM members WHERE id = $1`,
      [req.params.id]
    );
    if (rows.length === 0) {
      throw new ApiFail(404, 'Member not found');
    }
    res.json({ ok: true, data: rows[0] });
  })
);

// POST /api/members (admin only — create admin/crew/guest)
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  createMemberRules,
  wrapAsync(async (req, res) => {
    const { display_name, email, password, role, phone, college, stream, study_year } = req.body;

    const existing = await query('SELECT id FROM members WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      throw new ApiFail(409, 'Email already registered');
    }

    const passHash = await bcrypt.hash(password, 10);
    const { rows } = await query(
      `INSERT INTO members (display_name, email, phone, pass_hash, college, stream, study_year, role)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, display_name, email, phone, college, stream, study_year, role, is_active, created_at`,
      [
        display_name,
        email,
        phone || null,
        passHash,
        college || null,
        stream || null,
        study_year ? Number(study_year) : null,
        role,
      ]
    );

    res.status(201).json({ ok: true, data: rows[0] });
  })
);

// PUT /api/members/:id (admin or self; self cannot change own role)
router.put(
  '/:id',
  requireAuth,
  updateMemberRules,
  wrapAsync(async (req, res) => {
    const isAdmin = req.member.role === 'admin';
    const isSelf = req.member.id === req.params.id;
    if (!isAdmin && !isSelf) {
      throw new ApiFail(403, 'Forbidden');
    }

    const { rows: currentRows } = await query('SELECT * FROM members WHERE id = $1', [req.params.id]);
    if (currentRows.length === 0) {
      throw new ApiFail(404, 'Member not found');
    }
    const current = currentRows[0];

    const { display_name, phone, college, stream, study_year, role, oldPassword, newPassword } = req.body;

    // Self cannot change own role
    if (!isAdmin && role && role !== current.role) {
      throw new ApiFail(403, 'You cannot change your own role');
    }

    // Optional password change for self
    let nextHash = current.pass_hash;
    if (newPassword) {
      if (isSelf && !isAdmin) {
        if (!oldPassword) {
          throw new ApiFail(400, 'Current password is required to set a new password');
        }
        const ok = await bcrypt.compare(oldPassword, current.pass_hash);
        if (!ok) {
          throw new ApiFail(400, 'Current password is incorrect');
        }
      }
      nextHash = await bcrypt.hash(newPassword, 10);
    }

    const nextRole = isAdmin && role ? role : current.role;

    const { rows } = await query(
      `UPDATE members
       SET display_name = $1,
           phone = $2,
           college = $3,
           stream = $4,
           study_year = $5,
           role = $6,
           pass_hash = $7
       WHERE id = $8
       RETURNING id, display_name, email, phone, college, stream, study_year, role, is_active, created_at`,
      [
        display_name ?? current.display_name,
        phone !== undefined ? phone || null : current.phone,
        college !== undefined ? college || null : current.college,
        stream !== undefined ? stream || null : current.stream,
        study_year !== undefined ? (study_year ? Number(study_year) : null) : current.study_year,
        nextRole,
        nextHash,
        req.params.id,
      ]
    );

    res.json({ ok: true, data: rows[0] });
  })
);

// PUT /api/members/:id/toggle (admin only)
router.put(
  '/:id/toggle',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    if (req.member.id === req.params.id) {
      throw new ApiFail(400, 'You cannot deactivate your own account');
    }
    const { rows: target } = await query('SELECT id, role, is_active FROM members WHERE id = $1', [req.params.id]);
    if (target.length === 0) {
      throw new ApiFail(404, 'Member not found');
    }
    if (target[0].role === 'admin' && target[0].is_active) {
      const adminCount = await query("SELECT COUNT(*)::INT AS cnt FROM members WHERE role = 'admin' AND is_active = TRUE");
      if (adminCount.rows[0].cnt <= 1) {
        throw new ApiFail(400, 'Cannot deactivate the last active Control Room admin');
      }
    }

    const { rows } = await query(
      `UPDATE members SET is_active = NOT is_active WHERE id = $1
       RETURNING id, display_name, email, role, is_active`,
      [req.params.id]
    );
    res.json({ ok: true, data: rows[0] });
  })
);

// DELETE /api/members/:id (admin only; cannot delete self or last admin)
router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    if (req.member.id === req.params.id) {
      throw new ApiFail(400, 'You cannot delete your own account');
    }
    const { rows: target } = await query('SELECT id, role FROM members WHERE id = $1', [req.params.id]);
    if (target.length === 0) {
      throw new ApiFail(404, 'Member not found');
    }
    if (target[0].role === 'admin') {
      const adminCount = await query("SELECT COUNT(*)::INT AS cnt FROM members WHERE role = 'admin'");
      if (adminCount.rows[0].cnt <= 1) {
        throw new ApiFail(400, 'Cannot delete the last Control Room admin');
      }
    }

    await query('DELETE FROM members WHERE id = $1', [req.params.id]);
    res.json({ ok: true, data: { deleted: req.params.id } });
  })
);

module.exports = router;
