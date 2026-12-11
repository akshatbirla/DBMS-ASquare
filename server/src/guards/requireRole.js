const ApiFail = require('../helpers/ApiFail');

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.member) {
      return next(new ApiFail(401, 'Authentication required'));
    }
    if (!allowedRoles.includes(req.member.role)) {
      return next(new ApiFail(403, 'You do not have permission to access this resource'));
    }
    return next();
  };
}

module.exports = requireRole;
