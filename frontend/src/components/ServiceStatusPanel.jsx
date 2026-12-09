import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { SERVICE_STATUS_OPTIONS } from '../constants/domainOptions.js';

export function ServiceStatusPanel({
  services,
  loading,
  canEdit,
  onAddService,
  onEditService,
  onDeleteService,
  onQuickStatusChange,
}) {
  return (
    <section className="panel" aria-labelledby="services-heading">
      <div className="panel-header">
        <div>
          <h2 id="services-heading">Monitored Cloud Services</h2>
          <p className="page-subtitle" style={{ marginTop: '0.15rem' }}>
            Real-time operational status across core platform components.
          </p>
        </div>
        {canEdit && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onAddService}>
            <Plus size={15} aria-hidden="true" />
            Add Service
          </button>
        )}
      </div>

      {loading ? (
        <div className="empty-state" role="status">
          Loading services…
        </div>
      ) : services.length === 0 ? (
        <div className="empty-state">No services registered yet.</div>
      ) : (
        <div className="services-grid">
          {services.map((service) => (
            <article key={service.id} className="service-card">
              <div className="service-card-top">
                <div>
                  <h3>{service.name}</h3>
                  <span className="service-team">
                    {service.ownerTeam} &middot; {service.category}
                  </span>
                </div>
                <span className={`badge badge-${service.status}`}>
                  {service.status}
                </span>
              </div>

              <p className="service-desc">
                {service.description || 'No service description provided.'}
              </p>

              {service.endpointUrl && (
                <a
                  href={service.endpointUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    fontSize: '0.78rem',
                    color: '#2563eb',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    wordBreak: 'break-all',
                  }}
                >
                  <ExternalLink size={12} aria-hidden="true" />
                  {service.endpointUrl}
                </a>
              )}

              <div className="service-footer">
                <span>
                  {service.activeIncidents > 0
                    ? `${service.activeIncidents} active incident(s)`
                    : 'No active incidents'}
                </span>

                {canEdit && (
                  <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                    <select
                      aria-label={`Change status for ${service.name}`}
                      value={service.status}
                      onChange={(e) => onQuickStatusChange(service.id, e.target.value)}
                      style={{
                        fontSize: '0.78rem',
                        padding: '0.2rem 0.4rem',
                        borderRadius: '0.3rem',
                        border: '1px solid #cbd5e1',
                      }}
                    >
                      {SERVICE_STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-sm"
                      aria-label={`Edit ${service.name}`}
                      onClick={() => onEditService(service)}
                    >
                      <Pencil size={13} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      aria-label={`Delete ${service.name}`}
                      onClick={() => onDeleteService(service)}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
