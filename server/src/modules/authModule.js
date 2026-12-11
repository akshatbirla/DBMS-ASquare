const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { query } = require('../config/pool');
const { signMemberToken } = require('../config/tokens');
const requireAuth = require('../guards/requireAuth');
const wrapAsync = require('../helpers/wrapAsync');
const ApiFail = require('../helpers/ApiFail');
const {
  joinRules,
  signinRules,
  forgotRules,
  resetRules,
} = require('../checks/authCheck');

const router = express.Router();

// POST /api/auth/join — Public sign-up, always forces role = 'guest'
router.post(
  '/join',
  joinRules,
  wrapAsync(async (req, res) => {
    const { display_name, email, password, phone, college, stream, study_year } = req.body;

    const existing = await query('SELECT id FROM members WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      throw new ApiFail(409, 'An account with this email already exists');
    }

    const passHash = await bcrypt.hash(password, 10);

    const { rows } = await query(
      `INSERT INTO members (display_name, email, phone, pass_hash, college, stream, study_year, role)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'guest')
       RETURNING id, display_name, email, phone, college, stream, study_year, role, is_active, created_at`,
      [
        display_name,
        email,
        phone || null,
        passHash,
        college || null,
        stream || null,
        study_year ? Number(study_year) : null,
      ]
    );

    const member = rows[0];

    await query(
      `INSERT INTO alerts (member_id, heading, body)
       VALUES ($1, $2, $3)`,
      [
        member.id,
        'Welcome to Festora!',
        'Explore upcoming campus shows and book your pass in seconds.',
      ]
    );

    const token = signMemberToken(member);

    res.status(201).json({
      ok: true,
      data: { token, member },
    });
  })
);

// POST /api/auth/signin
router.post(
  '/signin',
  signinRules,
  wrapAsync(async (req, res) => {
    const { email, password } = req.body;

    const { rows } = await query(
      `SELECT id, display_name, email, phone, pass_hash, college, stream, study_year, role, is_active
       FROM members
       WHERE email = $1`,
      [email]
    );

    if (rows.length === 0) {
      throw new ApiFail(401, 'Invalid email or password');
    }

    const member = rows[0];
    if (!member.is_active) {
      throw new ApiFail(403, 'Account is deactivated. Contact Control Room.');
    }

    const match = await bcrypt.compare(password, member.pass_hash);
    if (!match) {
      throw new ApiFail(401, 'Invalid email or password');
    }

    const token = signMemberToken(member);
    const { pass_hash: _removed, ...safeMember } = member;

    res.json({
      ok: true,
      data: { token, member: safeMember },
    });
  })
);

// POST /api/auth/signout
router.post('/signout', (_req, res) => {
  res.json({ ok: true, data: { message: 'Signed out' } });
});

// POST /api/auth/forgot
router.post(
  '/forgot',
  forgotRules,
  wrapAsync(async (req, res) => {
    const { email } = req.body;
    const { rows } = await query('SELECT id FROM members WHERE email = $1', [email]);

    if (rows.length === 0) {
      return res.json({
        ok: true,
        data: {
          note: 'If an account exists, a reset link has been sent',
        },
      });
    }

    const plainToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(plainToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await query(
      `INSERT INTO reset_tokens (member_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [rows[0].id, tokenHash, expiresAt]
    );

    return res.json({
      ok: true,
      data: {
        note: 'If an account exists, a reset link has been sent',
        demoToken: plainToken,
      },
    });
  })
);

// POST /api/auth/reset
router.post(
  '/reset',
  resetRules,
  wrapAsync(async (req, res) => {
    const { token, newPassword } = req.body;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const { rows } = await query(
      `SELECT id, member_id, expires_at, spent
       FROM reset_tokens
       WHERE token_hash = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [tokenHash]
    );

    if (rows.length === 0) {
      throw new ApiFail(400, 'Invalid reset token');
    }

    const record = rows[0];
    if (record.spent) {
      throw new ApiFail(400, 'This reset token has already been used');
    }
    if (new Date() > new Date(record.expires_at)) {
      throw new ApiFail(400, 'Reset token has expired');
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await query('UPDATE members SET pass_hash = $1 WHERE id = $2', [newHash, record.member_id]);
    await query('UPDATE reset_tokens SET spent = TRUE WHERE id = $1', [record.id]);

    res.json({
      ok: true,
      data: { message: 'Password updated. You can now sign in.' },
    });
  })
);

// GET /api/auth/whoami
router.get(
  '/whoami',
  requireAuth,
  wrapAsync(async (req, res) => {
    const { rows } = await query(
      `SELECT id, display_name, email, phone, college, stream, study_year, role, is_active, created_at
       FROM members
       WHERE id = $1`,
      [req.member.id]
    );
    if (rows.length === 0) {
      throw new ApiFail(404, 'Member not found');
    }
    res.json({ ok: true, data: rows[0] });
  })
);

// POST /api/auth/dev-switch — Quick role switcher for local UI testing (non-production)
router.post(
  '/dev-switch',
  wrapAsync(async (req, res) => {
    if (process.env.NODE_ENV === 'production') {
      throw new ApiFail(403, 'Disabled in production');
    }
    const { role } = req.body;
    if (!['admin', 'crew', 'guest'].includes(role)) {
      throw new ApiFail(400, 'Role must be admin, crew, or guest');
    }
    const { rows } = await query(
      `SELECT id, display_name, email, phone, college, stream, study_year, role, is_active
       FROM members
       WHERE role = $1 AND is_active = TRUE
       ORDER BY created_at ASC
       LIMIT 1`,
      [role]
    );
    if (rows.length === 0) {
      throw new ApiFail(404, `No seeded ${role} account found`);
    }
    const member = rows[0];
    const token = signMemberToken(member);
    res.json({ ok: true, data: { token, member } });
  })
);

module.exports = router;
