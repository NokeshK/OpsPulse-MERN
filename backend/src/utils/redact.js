/**
 * Redact secret-bearing fragments (e.g. credentials embedded in MongoDB
 * connection strings) so they never reach logs or API responses.
 */

// Matches "scheme://user:password@host" (e.g. mongodb+srv://user:pass@cluster).
const CONNECTION_STRING_CREDENTIALS = /([a-z][a-z0-9+.-]*:\/\/)([^:@/\s]+):([^@/\s]+)@/gi;

// Matches sensitive query-string parameters such as "?password=...".
const SENSITIVE_QUERY_PARAM =
  /([?&](?:password|pwd|pass|secret|token|api[_-]?key)=)([^&#\s]+)/gi;

/**
 * Replace credential-looking values inside a string with `***`.
 * Non-string input is returned unchanged.
 */
export function redactSecrets(input) {
  if (typeof input !== 'string') return input;
  return input
    .replace(CONNECTION_STRING_CREDENTIALS, '$1$2:***@')
    .replace(SENSITIVE_QUERY_PARAM, '$1***');
}

/**
 * Build a log-safe view of an error: only the name and a redacted message,
 * never stacks, request data, or connection details.
 */
export function redactError(error) {
  if (!error) return { name: 'Error', message: 'Unknown error' };
  const rawMessage = error.message ? String(error.message) : String(error);
  return {
    name: error.name || 'Error',
    message: redactSecrets(rawMessage),
  };
}
