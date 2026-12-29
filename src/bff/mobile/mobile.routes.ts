import express from 'express';
import { mobileController } from '../controllers/mobile.controller';
import { authenticateJWT } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { mobileHomeValidation } from '../validators/mobile.validator';

/**
 * Mobile BFF (backend for frontend): screen-sized endpoints for the mobile
 * app. They compose the existing services; the generic resource endpoints
 * (/accounts, /transactions, /budgets…) stay the source for writes.
 * Session-only: the app signs in with email + password.
 */
const router = express.Router();

/**
 * @openapi
 * /api/mobile/home:
 *   get:
 *     tags: [Mobile]
 *     summary: Dashboard data for the mobile app in one request
 *     description: |
 *       Replaces the Dashboard's separate calls to `/auth/me`, `/accounts`,
 *       `/transactions/monthly/:y/:m`, `/transactions?limit=5`, `/budgets`
 *       and `/transactions/summary`. `activity.recentDates` are the instants of
 *       the latest 100 movements, for the streak the app computes.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema: { type: integer, minimum: 2000, maximum: 2100 }
 *         description: Send together with `month`. Defaults to the current local month.
 *       - in: query
 *         name: month
 *         schema: { type: integer, minimum: 0, maximum: 11 }
 *         description: 0-11 (January = 0). Send together with `year`.
 *     responses:
 *       200:
 *         description: Dashboard data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 data:
 *                   type: object
 *                   properties:
 *                     user: { $ref: '#/components/schemas/UserProfile' }
 *                     period:
 *                       type: object
 *                       properties:
 *                         year: { type: integer, example: 2026 }
 *                         month: { type: integer, example: 11, description: '0-11' }
 *                     accounts: { type: array, items: { type: object } }
 *                     totalBalance: { type: number, description: 'Sum of active accounts' }
 *                     monthSummary: { $ref: '#/components/schemas/TransactionTotals' }
 *                     budget: { type: object, nullable: true, description: 'Budget of the period, or null' }
 *                     recentTransactions: { type: array, items: { $ref: '#/components/schemas/Transaction' } }
 *                     activity:
 *                       type: object
 *                       properties:
 *                         summary: { $ref: '#/components/schemas/TransactionTotals' }
 *                         recentDates: { type: array, items: { type: string, format: date-time } }
 *       400: { description: 'Validation error (VALIDATION_ERROR)', content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       401: { $ref: '#/components/responses/UnauthorizedError' }
 */
router.get('/home', authenticateJWT, mobileHomeValidation, validate, mobileController.home.bind(mobileController));

export { router as mobileRoutes };
