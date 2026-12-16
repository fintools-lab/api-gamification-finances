import express from 'express';
import { plannedEventController } from '../controllers/plannedEvent.controller';
import { authenticateUserOrApiToken } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createPlannedEventValidation,
  plannedEventIdValidation,
  updatePlannedEventValidation
} from '../validators/plannedEvent.validator';

const router = express.Router();

/**
 * @openapi
 * /api/planned-events:
 *   get:
 *     tags: [Planned Events]
 *     summary: List planned events
 *     description: |
 *       Every expected income or expense of the user (bonuses, birthdays…),
 *       earliest first. A `yearly` event recurs on the same day every year
 *       from `date` on; clients expand occurrences for the year they show.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The user's planned events
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 data: { type: array, items: { $ref: '#/components/schemas/PlannedEvent' } }
 *       401: { $ref: '#/components/responses/UnauthorizedError' }
 *   post:
 *     tags: [Planned Events]
 *     summary: Create a planned event
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/CreatePlannedEventRequest' }
 *     responses:
 *       201:
 *         description: Created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 data: { $ref: '#/components/schemas/PlannedEvent' }
 *       400: { description: 'Validation error (VALIDATION_ERROR)', content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       401: { $ref: '#/components/responses/UnauthorizedError' }
 */
router.get('/', authenticateUserOrApiToken, plannedEventController.list.bind(plannedEventController));
router.post('/', authenticateUserOrApiToken, createPlannedEventValidation, validate, plannedEventController.create.bind(plannedEventController));

/**
 * @openapi
 * /api/planned-events/{id}:
 *   put:
 *     tags: [Planned Events]
 *     summary: Update a planned event
 *     description: Send only the fields to change. `note` set to null clears it.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/UpdatePlannedEventRequest' }
 *     responses:
 *       200:
 *         description: Updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 data: { $ref: '#/components/schemas/PlannedEvent' }
 *       400: { description: 'Validation error (VALIDATION_ERROR)', content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       401: { $ref: '#/components/responses/UnauthorizedError' }
 *       404: { description: 'Unknown or not yours (PLANNED_EVENT_NOT_FOUND)', content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *   delete:
 *     tags: [Planned Events]
 *     summary: Delete a planned event
 *     description: Deleting a yearly event removes every occurrence.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Deleted }
 *       401: { $ref: '#/components/responses/UnauthorizedError' }
 *       404: { description: 'Unknown or not yours (PLANNED_EVENT_NOT_FOUND)', content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.put('/:id', authenticateUserOrApiToken, plannedEventIdValidation, updatePlannedEventValidation, validate, plannedEventController.update.bind(plannedEventController));
router.delete('/:id', authenticateUserOrApiToken, plannedEventIdValidation, validate, plannedEventController.remove.bind(plannedEventController));

export { router as plannedEventRoutes };
