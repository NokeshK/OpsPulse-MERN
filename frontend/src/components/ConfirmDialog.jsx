import { ModalDialog } from './ModalDialog.jsx';

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <ModalDialog open={open} onClose={onCancel} title={title} size="sm">
      <p style={{ marginTop: 0 }}>{message}</p>
      <div className="dialog-footer">
        <button
          type="button"
          className="btn"
          autoFocus
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-danger"
          disabled={busy}
          onClick={onConfirm}
        >
          {busy ? 'Processing…' : confirmLabel}
        </button>
      </div>
    </ModalDialog>
  );
}
