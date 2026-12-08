// Focus helpers shared by both drawers.
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function focusableWithin(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE)).filter(
    (node) => !node.hidden && node.getAttribute('aria-hidden') !== 'true',
  );
}

// Keeps Tab inside the panel; returns true when the event was handled.
export function handleFocusTrap(ev, container) {
  if (!ev || ev.key !== 'Tab' || !container) return false;
  const items = focusableWithin(container);
  if (items.length === 0) {
    ev.preventDefault();
    return true;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (ev.shiftKey) {
    if (active === first || !container.contains(active)) {
      ev.preventDefault();
      last.focus();
      return true;
    }
    return false;
  }
  if (active === last || !container.contains(active)) {
    ev.preventDefault();
    first.focus();
    return true;
  }
  return false;
}
