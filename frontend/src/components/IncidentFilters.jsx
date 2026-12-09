import { useId } from 'react';
import { RotateCcw } from 'lucide-react';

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
            <option value="investigating">Investigating</option>
            <option value="identified">Identified</option>
            <option value="monitoring">Monitoring</option>
            <option value="resolved">Resolved</option>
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
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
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
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="severity">Highest severity</option>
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
