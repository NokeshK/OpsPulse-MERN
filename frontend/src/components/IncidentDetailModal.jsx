import { useEffect, useId, useState } from 'react';
import { ModalDialog } from './ModalDialog.jsx';

export function IncidentDetailModal({
  open,
  incident,
  canEdit,
  onClose,
  onPostUpdate,
}) {
  const [message, setMessage] = useState('');
  const [nextStatus, setNextStatus] = useState('investigating');
  const [rootCause, setRootCause] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const statusId = useId();
  const messageId = useId();
  const rootCauseId = useId();

  useEffect(() => {
    if (!open || !incident) return;
    setNextStatus(incident.status || 'investigating');
    setRootCause(incident.rootCause || '');
    setMessage('');
    setError('');
  }, [open, incident]);

  if (!incident) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onPostUpdate(incident.id, {
        message: message.trim(),
        status: nextStatus,
        ...(nextStatus === 'resolved' || rootCause.trim()
          ? { rootCause: rootCause.trim() }
          : {}),
      });
      setMessage('');
    } catch (err) {
      const detailText = err.details?.map((d) => d.message).join('. ');
      setError(detailText || err.message || 'Failed to post timeline update');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog open={open} onClose={onClose} title={incident.title}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.875rem' }}>
        <span className={`badge badge-${incident.severity}`}>{incident.severity}</span>
        <span className={`badge badge-${incident.status}`}>{incident.status}</span>
        <span className="tag-chip">Service: {incident.service?.name || 'Unknown'}</span>
        <span className="tag-chip">Assignee: {incident.assignee || 'Unassigned'}</span>
      </div>

      <p style={{ marginTop: 0 }}>{incident.description}</p>

      {incident.rootCause && (
        <div className="alert-banner info" style={{ marginBottom: '1rem' }}>
          <div>
            <strong>Root cause:</strong> {incident.rootCause}
          </div>
        </div>
      )}

      <h2 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Activity Timeline</h2>
      <ol className="timeline-list">
        {(incident.timeline || []).map((entry) => (
          <li key={entry.id || `${entry.createdAt}-${entry.message}`} className="timeline-item">
            <div className="timeline-meta">
              <span className={`badge badge-${entry.status}`}>{entry.status}</span>
              <span>{entry.authorName}</span>
              <span>&middot;</span>
              <time dateTime={entry.createdAt}>
                {new Date(entry.createdAt).toLocaleString()}
              </time>
            </div>
            <div>{entry.message}</div>
          </li>
        ))}
      </ol>

      {canEdit ? (
        <form onSubmit={handleSubmit} style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
          <h2 style={{ fontSize: '1rem', marginTop: 0 }}>Post Status Update</h2>
          {error && (
            <div className="alert-banner error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <div className="field">
            <label htmlFor={statusId}>Transition status</label>
            <select
              id={statusId}
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
            >
              <option value="investigating">Investigating</option>
              <option value="identified">Identified</option>
              <option value="monitoring">Monitoring</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor={messageId}>Timeline note</label>
            <textarea
              id={messageId}
              required
              minLength={3}
              maxLength={500}
              placeholder="Share mitigation progress, findings, or verification steps..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          {nextStatus === 'resolved' && (
            <div className="field">
              <label htmlFor={rootCauseId}>Root cause summary</label>
              <textarea
                id={rootCauseId}
                maxLength={1000}
                placeholder="Summarize why the incident happened and what prevented recurrence..."
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
              />
            </div>
          )}

          <div className="dialog-footer">
            <button type="button" className="btn" onClick={onClose}>
              Close
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Posting…' : 'Post update'}
            </button>
          </div>
        </form>
      ) : (
        <div className="dialog-footer">
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>
      )}
    </ModalDialog>
  );
}
