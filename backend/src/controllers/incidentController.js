import mongoose from 'mongoose';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess } from '../utils/response.js';

const SEVERITY_WEIGHT = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

const INCIDENT_POPULATE = [
  { path: 'service', select: 'name slug status category ownerTeam' },
  { path: 'reporter', select: 'name email role' },
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function populateIncidentQuery(query) {
  return query.populate(INCIDENT_POPULATE);
}

function populateIncident(doc) {
  return doc.populate(INCIDENT_POPULATE);
}

export const listIncidents = asyncHandler(async (req, res) => {
  const { status, severity, serviceId, q, sort, page, limit } = req.query;

  const filter = {};
  if (status === 'active') {
    filter.status = { $ne: 'resolved' };
  } else if (status && status !== 'all') {
    filter.status = status;
  }

  if (severity && severity !== 'all') {
    filter.severity = severity;
  }

  if (serviceId && serviceId !== 'all') {
    if (!mongoose.Types.ObjectId.isValid(serviceId)) {
      throw new AppError('Invalid serviceId filter parameter', 400, 'INVALID_OBJECT_ID');
    }
    filter.service = serviceId;
  }

  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    filter.$or = [
      { title: pattern },
      { description: pattern },
      { assignee: pattern },
      { tags: pattern },
    ];
  }

  const skip = (page - 1) * limit;

  let items;
  let totalMatched;

  if (sort === 'severity') {
    // Sort by severity weight in memory but only populate the requested page,
    // so the heavy populate step runs against `limit` docs, not the whole set.
    const matched = await Incident.find(filter).select('severity createdAt').lean();
    matched.sort((a, b) => {
      const diff = SEVERITY_WEIGHT[b.severity] - SEVERITY_WEIGHT[a.severity];
      return diff !== 0 ? diff : b.createdAt - a.createdAt;
    });
    totalMatched = matched.length;
    const pageIds = matched.slice(skip, skip + limit).map((row) => row._id);
    const docs = await populateIncidentQuery(Incident.find({ _id: { $in: pageIds } }));
    const byId = new Map(docs.map((doc) => [doc._id.toString(), doc]));
    items = pageIds.map((id) => byId.get(id.toString())).filter(Boolean);
  } else {
    const sortDir = sort === 'oldest' ? 1 : -1;
    [items, totalMatched] = await Promise.all([
      populateIncidentQuery(
        Incident.find(filter).sort({ createdAt: sortDir }).skip(skip).limit(limit)
      ),
      Incident.countDocuments(filter),
    ]);
  }

  const [statsSummary] = await Incident.aggregate([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        openCount: {
          $sum: { $cond: [{ $ne: ['$status', 'resolved'] }, 1, 0] },
        },
        criticalOpenCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$severity', 'critical'] },
                  { $ne: ['$status', 'resolved'] },
                ],
              },
              1,
              0,
            ],
          },
        },
        resolvedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] },
        },
        avgResolutionMs: {
          $avg: {
            $cond: [
              {
                $and: [
                  { $eq: ['$status', 'resolved'] },
                  { $ne: ['$resolvedAt', null] },
                ],
              },
              { $subtract: ['$resolvedAt', '$createdAt'] },
              null,
            ],
          },
        },
      },
    },
  ]);

  const stats = statsSummary
    ? {
        total: statsSummary.total,
        openCount: statsSummary.openCount,
        criticalOpenCount: statsSummary.criticalOpenCount,
        resolvedCount: statsSummary.resolvedCount,
        avgResolutionMinutes: statsSummary.avgResolutionMs
          ? Math.max(1, Math.round(statsSummary.avgResolutionMs / 60000))
          : null,
      }
    : {
        total: 0,
        openCount: 0,
        criticalOpenCount: 0,
        resolvedCount: 0,
        avgResolutionMinutes: null,
      };

  sendSuccess(res, {
    incidents: items.map((doc) => doc.toJSON()),
    pagination: {
      page,
      limit,
      total: totalMatched,
      totalPages: Math.max(1, Math.ceil(totalMatched / limit)),
    },
    stats,
  });
});

export const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await populateIncidentQuery(Incident.findById(req.params.id));
  if (!incident) {
    throw new AppError('Incident not found', 404, 'INCIDENT_NOT_FOUND');
  }

  sendSuccess(res, { incident: incident.toJSON() });
});

export const createIncident = asyncHandler(async (req, res) => {
  const { title, description, severity, status, serviceId, assignee, tags } = req.body;

  const service = await Service.findById(serviceId);
  if (!service) {
    throw new AppError('Referenced service does not exist', 404, 'SERVICE_NOT_FOUND');
  }

  const incident = await Incident.create({
    title,
    description,
    severity,
    status,
    service: service._id,
    reporter: req.user._id,
    assignee: assignee || 'Unassigned',
    tags,
    resolvedAt: status === 'resolved' ? new Date() : null,
    timeline: [
      {
        status,
        message: `Incident opened by ${req.user.name} (${severity} severity).`,
        authorName: req.user.name,
      },
    ],
  });

  await populateIncident(incident);

  sendSuccess(res, { incident: incident.toJSON() }, 201);
});

export const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404, 'INCIDENT_NOT_FOUND');
  }

  const { title, description, severity, status, serviceId, assignee, tags, rootCause, note } =
    req.body;

  if (serviceId) {
    const service = await Service.findById(serviceId);
    if (!service) {
      throw new AppError('Referenced service does not exist', 404, 'SERVICE_NOT_FOUND');
    }
    incident.service = service._id;
  }

  const previousStatus = incident.status;

  if (title !== undefined) incident.title = title;
  if (description !== undefined) incident.description = description;
  if (severity !== undefined) incident.severity = severity;
  if (assignee !== undefined) incident.assignee = assignee || 'Unassigned';
  if (tags !== undefined) incident.tags = tags;
  if (rootCause !== undefined) incident.rootCause = rootCause;

  if (status !== undefined) {
    incident.status = status;
    if (status === 'resolved' && !incident.resolvedAt) {
      incident.resolvedAt = new Date();
    } else if (status !== 'resolved') {
      incident.resolvedAt = null;
    }
  }

  if (status !== undefined && (status !== previousStatus || note)) {
    incident.timeline.push({
      status: incident.status,
      message:
        note ||
        `Status changed from ${previousStatus} to ${incident.status} by ${req.user.name}.`,
      authorName: req.user.name,
    });
  } else if (note) {
    incident.timeline.push({
      status: incident.status,
      message: note,
      authorName: req.user.name,
    });
  }

  await incident.save();
  await populateIncident(incident);

  sendSuccess(res, { incident: incident.toJSON() });
});

export const addTimelineEntry = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404, 'INCIDENT_NOT_FOUND');
  }

  const { message, status, rootCause } = req.body;
  const nextStatus = status || incident.status;

  incident.status = nextStatus;
  if (rootCause !== undefined) {
    incident.rootCause = rootCause;
  }

  if (nextStatus === 'resolved' && !incident.resolvedAt) {
    incident.resolvedAt = new Date();
  } else if (nextStatus !== 'resolved') {
    incident.resolvedAt = null;
  }

  incident.timeline.push({
    status: nextStatus,
    message,
    authorName: req.user.name,
  });

  await incident.save();
  await populateIncident(incident);

  sendSuccess(res, { incident: incident.toJSON() }, 201);
});

export const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findByIdAndDelete(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404, 'INCIDENT_NOT_FOUND');
  }

  sendSuccess(res, { deletedId: req.params.id });
});
