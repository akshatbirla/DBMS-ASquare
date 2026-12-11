const { body, validationResult } = require('express-validator');
const ApiFail = require('../helpers/ApiFail');

function handleValidation(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const fieldErrors = errors.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return next(new ApiFail(400, fieldErrors[0].message, fieldErrors));
  }
  return next();
}

const phoneRegex = /^(\+91[\-\s]?)?[0-9]{10}$/;

const joinRules = [
  body('display_name')
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Display name must be at least 3 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(phoneRegex)
    .withMessage('Phone must be 10 digits (optional +91 prefix)'),
  body('college')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 150 })
    .withMessage('College name is too long'),
  body('stream')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Stream is too long'),
  body('study_year')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 5 })
    .withMessage('Study year must be between 1 and 5'),
  handleValidation,
];

const signinRules = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Valid email is required')
    .normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidation,
];

const forgotRules = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Valid email is required')
    .normalizeEmail(),
  handleValidation,
];

const resetRules = [
  body('token').trim().notEmpty().withMessage('Reset token is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters'),
  handleValidation,
];

const createMemberRules = [
  body('display_name')
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Display name must be at least 3 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Valid email is required')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters'),
  body('role')
    .isIn(['admin', 'crew', 'guest'])
    .withMessage('Role must be admin, crew, or guest'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(phoneRegex)
    .withMessage('Phone must be 10 digits (optional +91 prefix)'),
  body('study_year')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 5 })
    .withMessage('Study year must be between 1 and 5'),
  handleValidation,
];

const updateMemberRules = [
  body('display_name')
    .optional()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Display name must be at least 3 characters'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(phoneRegex)
    .withMessage('Phone must be 10 digits (optional +91 prefix)'),
  body('study_year')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 5 })
    .withMessage('Study year must be between 1 and 5'),
  body('role')
    .optional()
    .isIn(['admin', 'crew', 'guest'])
    .withMessage('Invalid role'),
  body('newPassword')
    .optional({ values: 'falsy' })
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters'),
  handleValidation,
];

module.exports = {
  handleValidation,
  joinRules,
  signinRules,
  forgotRules,
  resetRules,
  createMemberRules,
  updateMemberRules,
};
