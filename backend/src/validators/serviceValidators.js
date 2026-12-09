import { z } from 'zod';
import { SERVICE_CATEGORIES, SERVICE_STATUSES } from '../models/Service.js';

export const createServiceSchema = z.object({
  name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(80),
  category: z.enum(SERVICE_CATEGORIES).optional().default('api'),
  ownerTeam: z.string().trim().min(2, 'Owner team is required').max(60),
  status: z.enum(SERVICE_STATUSES).optional().default('operational'),
  endpointUrl: z
    .string()
    .trim()
    .max(255)
    .refine((val) => val === '' || /^https?:\/\/.+/.test(val), {
      message: 'Endpoint URL must start with http:// or https://',
    })
    .optional()
    .default(''),
  description: z.string().trim().max(300).optional().default(''),
});

export const updateServiceSchema = createServiceSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided to update' }
);
