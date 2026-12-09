import { useEffect, useId, useState } from 'react';
import { ModalDialog } from './ModalDialog.jsx';

export function IncidentFormModal({
  open,
  incident,
  services,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(incident);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('medium');
  const [status, setStatus] = useState('investigating');
  const [serviceId, setServiceId] = useState('');
  const [assignee, setAssignee] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const titleId = useId();
  const descId = useId();
  const severityId = useId();
  const statusId = useId();
  const serviceIdField = useId();
  const assigneeId = useId();
  const tagsId = useId();
  const tagsHintId = useId();
  const rootCauseId = useId();

  useEffect(() => {
    if (!open) return;
    setError('');
    if (incident) {
      setTitle(incident.title || '');
      setDescription(incident.description || '');
      setSeverity(incident.severity || 'medium');
      setStatus(incident.status || 'investigating');
      setServiceId(incident.service?.id || incident.service?._id || services[0]?.id || '');
      setAssignee(incident.assignee || '');
      setTagsText((incident.tags || []).join(', '));
      setRootCause(incident.rootCause || '');
    } else {
      setTitle('');
      setDescription('');
      setSeverity('medium');
      setStatus('investigating');
      setServiceId(services[0]?.id || '');
      setAssignee('');
      setTagsText('');
      setRootCause('');
    }
  }, [open, incident, services]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 6);

    const payload = {
      title: title.trim(),
      description: description.trim(),
      severity,
      status,
      serviceId,
      assignee: assignee.trim() || 'Unassigned',
      tags,
      ...(isEditing ? { rootCause: rootCause.trim() } : {}),
    };

    setSubmitting(true);
    try {
      await onSave(payload, incident?.id);
      onClose();
    } catch (err) {
      const detailText = err.details?.map((d) => d.message).join('. ');
      setError(detailText || err.message || 'Unable to save incident');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Incident' : 'Report New Incident'}
    >
      {error && (
        <div className="alert-banner error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor={titleId}>Incident title</label>
          <span className="hint">Concise summary (5–140 characters).</span>
          <input
            id={titleId}
            name="title"
            type="text"
            required
            minLength={5}
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor={serviceIdField}>Impacted service</label>
            <select
              id={serviceIdField}
              name="serviceId"
              required
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
            >
              {services.map((svc) => (
                <option key={svc.id} value={svc.id}>
                  {svc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor={severityId}>Severity</label>
            <select
              id={severityId}
              name="severity"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
            >
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor={statusId}>Workflow status</label>
            <select
              id={statusId}
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="investigating">Investigating</option>
              <option value="identified">Identified</option>
              <option value="monitoring">Monitoring</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor={assigneeId}>Assignee</label>
            <input
              id={assigneeId}
              name="assignee"
              type="text"
              maxLength={80}
              placeholder="On-call engineer name"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor={descId}>Impact &amp; technical details</label>
          <span className="hint">At least 10 characters describing symptoms or blast radius.</span>
          <textarea
            id={descId}
            name="description"
            required
            minLength={10}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor={tagsId}>Tags</label>
          <span id={tagsHintId} className="hint">
            Comma-separated, up to 6 tags (e.g., ingress, tls, latency).
          </span>
          <input
            id={tagsId}
            name="tags"
            type="text"
            aria-describedby={tagsHintId}
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
          />
        </div>

        {isEditing && (
          <div className="field">
            <label htmlFor={rootCauseId}>Root cause summary</label>
            <textarea
              id={rootCauseId}
              name="rootCause"
              maxLength={1000}
              placeholder="Document the underlying cause once identified..."
              value={rootCause}
              onChange={(e) => setRootCause(e.target.value)}
            />
          </div>
        )}

        <div className="dialog-footer">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? 'Saving…'
              : isEditing
              ? 'Save changes'
              : 'Create incident'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
