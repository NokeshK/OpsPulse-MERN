import { Router } from 'express';
import {
  addTimelineEntry,
  createIncident,
  deleteIncident,
  getIncidentById,
  listIncidents,
  updateIncident,
} from '../controllers/incidentController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateObjectId, validateRequest } from '../middleware/validate.js';
import {
  addTimelineEntrySchema,
  createIncidentSchema,
  incidentQuerySchema,
  updateIncidentSchema,
} from '../validators/incidentValidators.js';

const router = Router();

router.get('/', validateRequest(incidentQuerySchema, 'query'), listIncidents);
router.get('/:id', validateObjectId('id'), getIncidentById);
router.post(
  '/',
  requireAuth,
  requireRole('engineer'),
  validateRequest(createIncidentSchema),
  createIncident
);
router.patch(
  '/:id',
  requireAuth,
  requireRole('engineer'),
  validateObjectId('id'),
  validateRequest(updateIncidentSchema),
  updateIncident
);
router.post(
  '/:id/timeline',
  requireAuth,
  requireRole('engineer'),
  validateObjectId('id'),
  validateRequest(addTimelineEntrySchema),
  addTimelineEntry
);
router.delete(
  '/:id',
  requireAuth,
  requireRole('engineer'),
  validateObjectId('id'),
  deleteIncident
);

export default router;
