// Focus helpers shared by both drawers.
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex], [contenteditable="true"], [contenteditable="plaintext-only"]';

function visibleForFocus(node, container) {
  if (node.matches(':disabled') || node.tabIndex < 0) return false;
  const view = node.ownerDocument.defaultView;
  for (let current = node; current && container.contains(current); current = current.parentElement) {
    if (current.hidden || current.hasAttribute('inert') || current.getAttribute('aria-hidden') === 'true') return false;
    const style = view.getComputedStyle(current);
    if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') return false;
  }
  return true;
}

export function focusableWithin(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE)).filter((node) => visibleForFocus(node, container));
}

// Keeps Tab inside the panel; returns true when the event was handled.
export function handleFocusTrap(ev, container) {
  if (!ev || ev.key !== 'Tab' || !container) return false;
  const items = focusableWithin(container);
  if (items.length === 0) {
    ev.preventDefault();
    container.focus();
    return true;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = container.ownerDocument.activeElement;
  if (ev.shiftKey) {
    if (active === first || active === container || !items.includes(active)) {
      ev.preventDefault();
      last.focus();
      return true;
    }
    return false;
  }
  if (active === last || active === container || !items.includes(active)) {
    ev.preventDefault();
    first.focus();
    return true;
  }
  return false;
}
