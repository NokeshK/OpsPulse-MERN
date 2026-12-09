/**
 * Reusable inline error banner used across forms and dialogs.
 */
export function FormError({ message }) {
  if (!message) return null;

  return (
    <div className="alert-banner error" role="alert">
      <span>{message}</span>
    </div>
  );
}
