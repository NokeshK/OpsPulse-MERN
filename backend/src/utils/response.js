/**
 * Send a standard success envelope: { success: true, data }.
 * Keeps every endpoint's response shape identical.
 */
export function sendSuccess(res, data, statusCode = 200) {
  return res.status(statusCode).json({ success: true, data });
}
