/**
 * Convert a human-readable name into a URL-safe slug.
 * Shared by the Service model and controller so slug generation stays consistent.
 */
export function slugify(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
