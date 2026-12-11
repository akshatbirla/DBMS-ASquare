const { body } = require('express-validator');
const { handleValidation } = require('./authCheck');

const createShowRules = [
  body('headline')
    .trim()
    .notEmpty()
    .withMessage('Show headline is required')
    .isLength({ max: 200 })
    .withMessage('Headline max 200 characters'),
  body('details').trim().notEmpty().withMessage('Show details are required'),
  body('tag_id').isUUID().withMessage('Valid tag is required'),
  body('place').trim().notEmpty().withMessage('Venue place is required'),
  body('seat_limit')
    .isInt({ min: 1, max: 5000 })
    .withMessage('Seat limit must be between 1 and 5000'),
  body('booking_cutoff')
    .isISO8601()
    .withMessage('Valid booking cutoff timestamp is required'),
  body('ticket_price')
    .isFloat({ min: 0 })
    .withMessage('Ticket price must be 0 or greater'),
  body('show_status')
    .optional()
    .isIn(['idea', 'live'])
    .withMessage('Initial status can only be idea or live'),
  handleValidation,
];

const updateShowAdminRules = [
  body('headline').optional().trim().notEmpty().withMessage('Show headline cannot be empty'),
  body('details').optional().trim().notEmpty().withMessage('Show details cannot be empty'),
  body('tag_id').optional().isUUID().withMessage('Invalid tag ID'),
  body('seat_limit')
    .optional()
    .isInt({ min: 1, max: 5000 })
    .withMessage('Seat limit must be between 1 and 5000'),
  body('ticket_price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Ticket price must be 0 or greater'),
  handleValidation,
];

const updateShowCrewRules = [
  body('details').optional().trim().notEmpty().withMessage('Details cannot be empty'),
  body('place').optional().trim().notEmpty().withMessage('Venue place cannot be empty'),
  handleValidation,
];

module.exports = {
  createShowRules,
  updateShowAdminRules,
  updateShowCrewRules,
};
