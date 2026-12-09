import { z } from 'zod';
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../models/Incident.js';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const createIncidentSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(140),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  severity: z.enum(INCIDENT_SEVERITIES).default('medium'),
  status: z.enum(INCIDENT_STATUSES).optional().default('investigating'),
  serviceId: z.string().regex(objectIdRegex, 'Valid serviceId is required'),
  assignee: z.string().trim().max(80).optional().default('Unassigned'),
  tags: z
    .array(z.string().trim().min(1).max(24))
    .max(6, 'At most 6 tags are allowed')
    .optional()
    .default([]),
});

export const updateIncidentSchema = z
  .object({
    title: z.string().trim().min(5).max(140).optional(),
    description: z.string().trim().min(10).max(2000).optional(),
    severity: z.enum(INCIDENT_SEVERITIES).optional(),
    status: z.enum(INCIDENT_STATUSES).optional(),
    serviceId: z.string().regex(objectIdRegex, 'Valid serviceId is required').optional(),
    assignee: z.string().trim().max(80).optional(),
    tags: z.array(z.string().trim().min(1).max(24)).max(6).optional(),
    rootCause: z.string().trim().max(1000).optional(),
    note: z.string().trim().max(500).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

export const addTimelineEntrySchema = z.object({
  message: z.string().trim().min(3, 'Update message must be at least 3 characters').max(500),
  status: z.enum(INCIDENT_STATUSES).optional(),
  rootCause: z.string().trim().max(1000).optional(),
});

export const incidentQuerySchema = z.object({
  status: z.enum([...INCIDENT_STATUSES, 'all', 'active']).optional().default('all'),
  severity: z.enum([...INCIDENT_SEVERITIES, 'all']).optional().default('all'),
  serviceId: z.string().optional().default('all'),
  q: z.string().trim().max(100).optional().default(''),
  sort: z.enum(['newest', 'oldest', 'severity']).optional().default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});
