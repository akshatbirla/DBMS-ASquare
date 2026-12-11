const { verifyMemberToken } = require('../config/tokens');
const { query } = require('../config/pool');
const ApiFail = require('../helpers/ApiFail');

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new ApiFail(401, 'Authentication required');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiFail(401, 'Authentication token missing');
    }

    let decoded;
    try {
      decoded = verifyMemberToken(token);
    } catch (err) {
      throw new ApiFail(401, 'Invalid or expired session token');
    }

    const { rows } = await query(
      'SELECT id, display_name, email, role, is_active FROM members WHERE id = $1',
      [decoded.id]
    );

    if (rows.length === 0) {
      throw new ApiFail(401, 'Account no longer exists');
    }
    if (!rows[0].is_active) {
      throw new ApiFail(403, 'Account is deactivated. Contact Control Room.');
    }

    req.member = {
      id: rows[0].id,
      display_name: rows[0].display_name,
      email: rows[0].email,
      role: rows[0].role,
    };
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = requireAuth;
