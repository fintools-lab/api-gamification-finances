import { query } from 'express-validator';

/**
 * Validation schemas for the mobile BFF endpoints
 */

/**
 * GET /mobile/home — optional `year` + `month` (0-11, the Budget convention),
 * sent together or not at all. Without them the current local month is used.
 */
export const mobileHomeValidation = [
  query('year')
    .optional()
    .isInt({ min: 2000, max: 2100 })
    .withMessage('Year must be between 2000 and 2100')
    .bail()
    .custom((_value, { req }) => req.query?.month !== undefined)
    .withMessage('Send year and month together'),
  query('month')
    .optional()
    .isInt({ min: 0, max: 11 })
    .withMessage('Month must be between 0 and 11')
    .bail()
    .custom((_value, { req }) => req.query?.year !== undefined)
    .withMessage('Send year and month together')
];
