import { useId } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  INCIDENT_SEVERITY_OPTIONS,
  INCIDENT_SORT_OPTIONS,
  INCIDENT_STATUS_OPTIONS,
} from '../constants/domainOptions.js';

export function IncidentFilters({ filters, services, onChange, onReset }) {
  const qId = useId();
  const statusId = useId();
  const severityId = useId();
  const serviceId = useId();
  const sortId = useId();

  return (
    <search aria-label="Filter incidents">
      <form
        className="filter-form"
        onSubmit={(e) => {
          e.preventDefault();
        }}
      >
        <div className="field" style={{ marginBlockEnd: 0 }}>
          <label htmlFor={qId}>Search incidents</label>
          <input
            id={qId}
            name="q"
            type="search"
            placeholder="Title, assignee, or tag..."
            value={filters.q}
            onChange={(e) => onChange({ q: e.target.value, page: 1 })}
          />
        </div>

        <div className="field" style={{ marginBlockEnd: 0 }}>
          <label htmlFor={statusId}>Status</label>
          <select
            id={statusId}
            name="status"
            value={filters.status}
            onChange={(e) => onChange({ status: e.target.value, page: 1 })}
          >
            <option value="all">All statuses</option>
            <option value="active">Active (Open)</option>
            {INCIDENT_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field" style={{ marginBlockEnd: 0 }}>
          <label htmlFor={severityId}>Severity</label>
          <select
            id={severityId}
            name="severity"
            value={filters.severity}
            onChange={(e) => onChange({ severity: e.target.value, page: 1 })}
          >
            <option value="all">All severities</option>
            {INCIDENT_SEVERITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field" style={{ marginBlockEnd: 0 }}>
          <label htmlFor={serviceId}>Service</label>
          <select
            id={serviceId}
            name="serviceId"
            value={filters.serviceId}
            onChange={(e) => onChange({ serviceId: e.target.value, page: 1 })}
          >
            <option value="all">All services</option>
            {services.map((svc) => (
              <option key={svc.id} value={svc.id}>
                {svc.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field" style={{ marginBlockEnd: 0 }}>
          <label htmlFor={sortId}>Sort by</label>
          <select
            id={sortId}
            name="sort"
            value={filters.sort}
            onChange={(e) => onChange({ sort: e.target.value, page: 1 })}
          >
            {INCIDENT_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <button type="button" className="btn" onClick={onReset}>
          <RotateCcw size={15} aria-hidden="true" />
          Reset
        </button>
      </form>
    </search>
  );
}
