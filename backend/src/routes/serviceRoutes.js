import { Router } from 'express';
import {
  createService,
  deleteService,
  listServices,
  updateService,
} from '../controllers/serviceController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateObjectId, validateRequest } from '../middleware/validate.js';
import { createServiceSchema, updateServiceSchema } from '../validators/serviceValidators.js';

const router = Router();

router.get('/', listServices);
router.post(
  '/',
  requireAuth,
  requireRole('engineer'),
  validateRequest(createServiceSchema),
  createService
);
router.patch(
  '/:id',
  requireAuth,
  requireRole('engineer'),
  validateObjectId('id'),
  validateRequest(updateServiceSchema),
  updateService
);
router.delete(
  '/:id',
  requireAuth,
  requireRole('engineer'),
  validateObjectId('id'),
  deleteService
);

export default router;
