// Shared option lists so filters, forms, and panels stay in sync.
// Values mirror the backend enums; labels are the human-readable form.

export const INCIDENT_SEVERITY_OPTIONS = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

export const INCIDENT_STATUS_OPTIONS = [
  { value: 'investigating', label: 'Investigating' },
  { value: 'identified', label: 'Identified' },
  { value: 'monitoring', label: 'Monitoring' },
  { value: 'resolved', label: 'Resolved' },
];

export const INCIDENT_SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'severity', label: 'Highest severity' },
];

export const SERVICE_STATUS_OPTIONS = [
  { value: 'operational', label: 'Operational' },
  { value: 'degraded', label: 'Degraded' },
  { value: 'outage', label: 'Outage' },
  { value: 'maintenance', label: 'Maintenance' },
];

export const SERVICE_CATEGORY_OPTIONS = [
  { value: 'api', label: 'API' },
  { value: 'database', label: 'Database' },
  { value: 'infrastructure', label: 'Infrastructure' },
  { value: 'worker', label: 'Worker' },
  { value: 'frontend', label: 'Frontend' },
];
