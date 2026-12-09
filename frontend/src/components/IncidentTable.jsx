import { useId } from 'react';
import { Pencil, Trash2 } from 'lucide-react';

function formatRelativeTime(isoDate) {
  if (!isoDate) return '—';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.max(1, Math.round(diffMs / 60000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export function IncidentTable({
  incidents,
  pagination,
  loading,
  canEdit,
  onInspect,
  onEdit,
  onDelete,
  onPageChange,
}) {
  const captionId = useId();

  if (loading) {
    return (
      <div className="empty-state" role="status">
        Loading incidents…
      </div>
    );
  }

  if (!incidents.length) {
    return (
      <div className="empty-state">
        <p style={{ margin: 0, fontWeight: 600 }}>No incidents match your current filters.</p>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem' }}>
          Try clearing filters or log a new incident to track an issue.
        </p>
      </div>
    );
  }

  return (
    <>
      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className="table-wrapper"
      >
        <table className="data-table">
          <caption id={captionId}>
            Incidents Feed ({pagination.total} matching)
          </caption>
          <thead>
            <tr>
              <th scope="col">Incident</th>
              <th scope="col">Service</th>
              <th scope="col">Severity</th>
              <th scope="col">Status</th>
              <th scope="col">Assignee</th>
              <th scope="col">Opened</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((incident) => (
              <tr key={incident.id}>
                <th scope="row">
                  <button
                    type="button"
                    className="incident-title-btn"
                    onClick={() => onInspect(incident)}
                  >
                    {incident.title}
                  </button>
                  {incident.tags?.length > 0 && (
                    <div className="tag-list">
                      {incident.tags.map((tag) => (
                        <span key={tag} className="tag-chip">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </th>
                <td data-label="Service">{incident.service?.name || 'Unknown'}</td>
                <td data-label="Severity">
                  <span className={`badge badge-${incident.severity}`}>
                    {incident.severity}
                  </span>
                </td>
                <td data-label="Status">
                  <span className={`badge badge-${incident.status}`}>
                    {incident.status}
                  </span>
                </td>
                <td data-label="Assignee">{incident.assignee || 'Unassigned'}</td>
                <td data-label="Opened" title={new Date(incident.createdAt).toLocaleString()}>
                  {formatRelativeTime(incident.createdAt)}
                </td>
                <td data-label="Actions">
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onInspect(incident)}
                      aria-label={`Inspect ${incident.title}`}
                    >
                      Timeline
                    </button>
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onEdit(incident)}
                          aria-label={`Edit ${incident.title}`}
                        >
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => onDelete(incident)}
                          aria-label={`Delete ${incident.title}`}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="pagination-bar">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </>
  );
}
