// Lets Tally-only settings pages reach the mounted normal-view preview
// without importing the render module (avoids a circular import).
const contexts = new WeakMap();
export function setPreviewContext(doc, ctx) { contexts.set(doc, ctx); }
export function getPreviewContext(doc) { return contexts.get(doc) || null; }
export function deletePreviewContext(doc) { contexts.delete(doc); }
