// U15 feedback and developer-admin facts. No reviews exist at the start and
// no submission, upload or moderation is implemented.
export const FEEDBACK_TYPES = Object.freeze(['impression','improvement','feature','bug']);
export const FEEDBACK_SCOPES = Object.freeze(['public','private']);
export const FEEDBACK_STATUSES = Object.freeze(['new','considering','working','done','declined']);
export const ADMIN_TOOLS = Object.freeze(['tally']);
export function emptyFeedbackSummary() {
 return { count: 0, average: null, reviews: [] };
}
export function formatAverage(summary) {
 if (!summary || !summary.count || summary.average === null) return '--';
 return String(Math.round(summary.average * 10) / 10);
}
export function filterAdminRows(rows, filter) {
 if (!Array.isArray(rows)) return [];
 return rows.filter((row) => {
  if (filter.tool && filter.tool !== 'all' && row.tool !== filter.tool) return false;
  if (filter.type && filter.type !== 'all' && row.type !== filter.type) return false;
  if (filter.status && filter.status !== 'all' && row.status !== filter.status) return false;
  return true;
 });
}
