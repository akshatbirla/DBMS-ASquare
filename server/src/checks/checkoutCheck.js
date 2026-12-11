const { body } = require('express-validator');
const { handleValidation } = require('./authCheck');

const checkoutRules = [
  body('show_id').isUUID().withMessage('Valid show_id is required'),
  body('items')
    .isArray({ min: 1 })
    .withMessage('Select at least one ticket type'),
  body('items.*.ticket_type_id')
    .isUUID()
    .withMessage('Valid ticket_type_id is required'),
  body('items.*.quantity')
    .isInt({ min: 1, max: 20 })
    .withMessage('Ticket quantity must be at least 1'),
  body('items.*.donation_amount')
    .optional({ values: 'null' })
    .isFloat({ min: 0 })
    .withMessage('Donation amount must be >= 0'),
  body('addons').optional().isArray(),
  body('answers').optional().isArray(),
  body('promo_code').optional({ values: 'falsy' }).trim(),
  body('show_date_id').optional({ values: 'falsy' }).isUUID(),
  body('waitlist_if_full').optional().isBoolean(),
  body('marketing_opt_in').optional().isBoolean(),
  handleValidation,
];

const refundRules = [
  body('amount').isFloat({ gt: 0 }).withMessage('Refund amount must be > 0'),
  body('kind').isIn(['full', 'partial']).withMessage('kind must be full or partial'),
  body('reason').optional({ values: 'falsy' }).trim(),
  handleValidation,
];

const manualBookingRules = [
  body('show_id').isUUID().withMessage('Valid show_id is required'),
  body('display_name').trim().isLength({ min: 2 }).withMessage('Guest name is required'),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('ticket_type_id').optional({ values: 'falsy' }).isUUID(),
  handleValidation,
];

module.exports = {
  checkoutRules,
  refundRules,
  manualBookingRules,
};
