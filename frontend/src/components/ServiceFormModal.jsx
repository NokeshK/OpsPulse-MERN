import { useEffect, useId, useState } from 'react';
import { ModalDialog } from './ModalDialog.jsx';

export function ServiceFormModal({ open, service, onClose, onSave }) {
  const isEditing = Boolean(service);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('api');
  const [ownerTeam, setOwnerTeam] = useState('');
  const [status, setStatus] = useState('operational');
  const [endpointUrl, setEndpointUrl] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nameId = useId();
  const categoryId = useId();
  const teamId = useId();
  const statusId = useId();
  const urlId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;
    setError('');
    if (service) {
      setName(service.name || '');
      setCategory(service.category || 'api');
      setOwnerTeam(service.ownerTeam || '');
      setStatus(service.status || 'operational');
      setEndpointUrl(service.endpointUrl || '');
      setDescription(service.description || '');
    } else {
      setName('');
      setCategory('api');
      setOwnerTeam('');
      setStatus('operational');
      setEndpointUrl('');
      setDescription('');
    }
  }, [open, service]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSave(
        {
          name: name.trim(),
          category,
          ownerTeam: ownerTeam.trim(),
          status,
          endpointUrl: endpointUrl.trim(),
          description: description.trim(),
        },
        service?.id
      );
      onClose();
    } catch (err) {
      const detailText = err.details?.map((d) => d.message).join('. ');
      setError(detailText || err.message || 'Unable to save service');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Service' : 'Register Cloud Service'}
    >
      {error && (
        <div className="alert-banner error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor={nameId}>Service name</label>
          <input
            id={nameId}
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor={categoryId}>Category</label>
            <select
              id={categoryId}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="api">API</option>
              <option value="database">Database</option>
              <option value="infrastructure">Infrastructure</option>
              <option value="worker">Worker</option>
              <option value="frontend">Frontend</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor={statusId}>Operational status</label>
            <select
              id={statusId}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="operational">Operational</option>
              <option value="degraded">Degraded</option>
              <option value="outage">Outage</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor={teamId}>Owning team</label>
          <input
            id={teamId}
            required
            minLength={2}
            maxLength={60}
            placeholder="e.g., Cloud SRE"
            value={ownerTeam}
            onChange={(e) => setOwnerTeam(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor={urlId}>Health endpoint URL (optional)</label>
          <span className="hint">Must begin with http:// or https://</span>
          <input
            id={urlId}
            type="url"
            maxLength={255}
            placeholder="https://service.internal/health"
            value={endpointUrl}
            onChange={(e) => setEndpointUrl(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor={descId}>Description</label>
          <textarea
            id={descId}
            maxLength={300}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="dialog-footer">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? 'Saving…'
              : isEditing
              ? 'Save service'
              : 'Create service'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
