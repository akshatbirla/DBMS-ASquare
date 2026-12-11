const jwt = require('jsonwebtoken');

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '12h';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured in environment variables');
  }
  return secret;
}

function signMemberToken(member) {
  return jwt.sign(
    {
      id: member.id,
      role: member.role,
      email: member.email,
    },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function verifyMemberToken(token) {
  return jwt.verify(token, getJwtSecret());
}

module.exports = {
  JWT_EXPIRES_IN,
  signMemberToken,
  verifyMemberToken,
};
