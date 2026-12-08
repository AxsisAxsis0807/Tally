// Small polite status region, used for "not connected" notices.
import { el, clear } from '../core/dom.js';

export function createNotifier(host, { silent = false } = {}) {
  const region = el('div', {
    class: 'mui-toast-region',
    attrs: { role: 'status', 'aria-live': 'polite' },
  });
  host.appendChild(region);
  let timer = null;
  let frame = null;

  function notify(message) {
    if (!message || silent) return;
    if (timer) clearTimeout(timer);
    clear(region);
    const toast = el('div', { class: 'mui-toast', text: message });
    region.appendChild(toast);
    if (typeof requestAnimationFrame === 'function') {
      frame = requestAnimationFrame(() => { frame = null; if (region.isConnected) toast.classList.add('is-visible'); });
    } else {
      toast.classList.add('is-visible');
    }
    timer = setTimeout(() => {
      clear(region);
      timer = null;
    }, 2800);
  }

  return {
    notify,
    destroy() {
      if (timer) clearTimeout(timer);
      if (frame !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      region.remove();
    },
  };
}
