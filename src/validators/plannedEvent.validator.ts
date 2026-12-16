import { body, param } from 'express-validator';
import { PLANNED_EVENT_REPEATS, PLANNED_EVENT_TYPES } from '../dto/request/plannedEvent.dto';

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** A real calendar day as `YYYY-MM-DD` (rejects 2026-02-30). */
const isCalendarDay = (value: unknown): boolean => {
  if (typeof value !== 'string' || !DAY_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

const fields = (optional: boolean) => {
  const opt = <T extends { optional: () => T }>(chain: T): T => (optional ? chain.optional() : chain);
  return [
    opt(body('title'))
      .isString().withMessage('Title must be text').bail()
      .trim()
      .notEmpty().withMessage('Title is required')
      .isLength({ max: 100 }).withMessage('Title must not exceed 100 characters'),
    opt(body('type'))
      .isIn(PLANNED_EVENT_TYPES).withMessage(`Type must be one of: ${PLANNED_EVENT_TYPES.join(', ')}`),
    opt(body('amount'))
      .isFloat({ gt: 0 }).withMessage('Amount must be a number greater than 0')
      .toFloat(),
    opt(body('date'))
      .custom(isCalendarDay).withMessage('Date must be a calendar day in YYYY-MM-DD format'),
    body('repeat')
      .optional()
      .isIn(PLANNED_EVENT_REPEATS).withMessage(`Repeat must be one of: ${PLANNED_EVENT_REPEATS.join(', ')}`),
    body('note')
      .optional({ values: 'null' })
      .isString().withMessage('Note must be text')
      .isLength({ max: 500 }).withMessage('Note must not exceed 500 characters')
  ];
};

export const createPlannedEventValidation = fields(false);
export const updatePlannedEventValidation = fields(true);

export const plannedEventIdValidation = [
  param('id').isUUID().withMessage('Planned event ID must be a valid UUID')
];
