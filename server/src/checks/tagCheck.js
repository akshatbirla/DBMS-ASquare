const { body } = require('express-validator');
const { handleValidation } = require('./authCheck');

const tagRules = [
  body('tag_name')
    .trim()
    .notEmpty()
    .withMessage('Tag name is required')
    .isLength({ max: 80 })
    .withMessage('Tag name max 80 characters'),
  body('tag_note').optional({ values: 'falsy' }).trim(),
  body('tag_colour')
    .optional({ values: 'falsy' })
    .matches(/^#[0-9A-Fa-f]{6}$/)
    .withMessage('Tag colour must be a 6-digit hex code like #FFB020'),
  handleValidation,
];

module.exports = { tagRules };
