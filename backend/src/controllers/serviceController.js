import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { slugify } from '../utils/slugify.js';
import { sendSuccess } from '../utils/response.js';

export const listServices = asyncHandler(async (_req, res) => {
  const [services, activeCounts] = await Promise.all([
    Service.find().sort({ name: 1 }),
    Incident.aggregate([
      { $match: { status: { $ne: 'resolved' } } },
      { $group: { _id: '$service', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(
    activeCounts.map((item) => [item._id.toString(), item.count])
  );

  const enriched = services.map((svc) => ({
    ...svc.toJSON(),
    activeIncidents: countMap.get(svc._id.toString()) || 0,
  }));

  const summary = {
    total: enriched.length,
    operational: enriched.filter((s) => s.status === 'operational').length,
    degraded: enriched.filter((s) => s.status === 'degraded').length,
    outage: enriched.filter((s) => s.status === 'outage').length,
    maintenance: enriched.filter((s) => s.status === 'maintenance').length,
  };

  sendSuccess(res, { services: enriched, summary });
});

export const createService = asyncHandler(async (req, res) => {
  const { name, category, ownerTeam, status, endpointUrl, description } = req.body;
  const slug = slugify(name);

  const existing = await Service.findOne({ slug });
  if (existing) {
    throw new AppError(`Service "${name}" already exists`, 409, 'DUPLICATE_SERVICE');
  }

  const service = await Service.create({
    name,
    slug,
    category,
    ownerTeam,
    status,
    endpointUrl,
    description,
  });

  sendSuccess(res, { service: { ...service.toJSON(), activeIncidents: 0 } }, 201);
});

export const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Service not found', 404, 'SERVICE_NOT_FOUND');
  }

  const updatable = ['name', 'category', 'ownerTeam', 'status', 'endpointUrl', 'description'];
  for (const field of updatable) {
    if (req.body[field] !== undefined) {
      service[field] = req.body[field];
    }
  }

  if (req.body.name) {
    const nextSlug = slugify(req.body.name);
    if (nextSlug !== service.slug) {
      const duplicate = await Service.findOne({ slug: nextSlug, _id: { $ne: service._id } });
      if (duplicate) {
        throw new AppError(`Service "${req.body.name}" already exists`, 409, 'DUPLICATE_SERVICE');
      }
      service.slug = nextSlug;
    }
  }

  await service.save();

  const activeIncidents = await Incident.countDocuments({
    service: service._id,
    status: { $ne: 'resolved' },
  });

  sendSuccess(res, { service: { ...service.toJSON(), activeIncidents } });
});

export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Service not found', 404, 'SERVICE_NOT_FOUND');
  }

  const linkedCount = await Incident.countDocuments({ service: service._id });
  if (linkedCount > 0) {
    throw new AppError(
      `Cannot delete "${service.name}" while ${linkedCount} linked incident(s) exist`,
      409,
      'SERVICE_HAS_INCIDENTS'
    );
  }

  await service.deleteOne();

  sendSuccess(res, { deletedId: req.params.id });
});
