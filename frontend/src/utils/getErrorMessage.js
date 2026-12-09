/**
 * Normalise an error thrown by the API client into a display-ready string.
 * Prefers field-level validation messages from `err.details` when present.
 */
export function getErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;

  const detailText = Array.isArray(err.details)
    ? err.details
        .map((detail) => detail?.message)
        .filter(Boolean)
        .join('. ')
    : '';

  return detailText || err.message || fallback;
}
