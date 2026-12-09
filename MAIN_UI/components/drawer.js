// Shared drawer used by both sides. Left and right share exactly the same
// open/close, focus and spacing behaviour; only the side and the views differ.
import { el, clear } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { handleFocusTrap } from '../core/a11y.js';

let openDrawers = 0;

function lockScroll(locked) {
  openDrawers = Math.max(0, openDrawers + (locked ? 1 : -1));
  document.documentElement.classList.toggle('mui-scroll-lock', openDrawers > 0);
}

export function createDrawer({ host, side, t, views, rootId }) {
  let stack = [rootId];
  let returnFocusIds = [];
  let returnScrollTops = [];
  let isOpen = false;
  let opener = null;

  const title = el('h2', { class: 'mui-drawer__title', id: `mui-drawer-title-${side}` });
  const backButton = el('button', {
    class: 'mui-icon-btn mui-drawer__back',
    type: 'button',
    attrs: { 'aria-label': t('menu.back'), title: t('menu.back') },
  }, icon('chevronLeft'));
  const closeButton = el('button', {
    class: 'mui-icon-btn mui-drawer__close',
    type: 'button',
    attrs: { 'aria-label': t('menu.close'), title: t('menu.close') },
  }, icon('x'));
  const body = el('div', { class: 'mui-drawer__body' });

  const panel = el('div', {
    class: 'mui-drawer',
    attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': title.id, tabindex: '-1' },
  }, [
    el('div', { class: 'mui-drawer__head' }, [backButton, title, closeButton]),
    body,
  ]);

  const overlay = el('div', { class: `mui-overlay mui-overlay--${side}`, dataset: { side } }, panel);
  const shell = host.querySelector('.mui-shell');
  backButton.dataset.muiFocusId = 'drawer:back';
  closeButton.dataset.muiFocusId = 'drawer:close';
  overlay.setAttribute('inert', '');
  overlay.setAttribute('aria-hidden', 'true');
  host.appendChild(overlay);

  // Escape closes from anywhere, even if focus was moved out of the panel by
  // a re-render. Tab trapping stays on the panel.
  const onDocumentKeyDown = (ev) => {
    if (!isOpen) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      api.close();
    } else if (ev.key === 'Tab' && !overlay.contains(document.activeElement)) {
      handleFocusTrap(ev, panel);
    }
  };
  document.addEventListener('keydown', onDocumentKeyDown);

  const api = {
    get isOpen() {
      return isOpen;
    },
    get currentView() {
      return stack[stack.length - 1];
    },
    open(trigger) {
      if (isOpen) return;
      opener = trigger || document.activeElement;
      stack = [rootId];
      returnFocusIds = [];
      returnScrollTops = [];
      isOpen = true;
      overlay.removeAttribute('inert');
      overlay.removeAttribute('aria-hidden');
      overlay.classList.add('is-open');
      shell?.setAttribute('inert', '');
      lockScroll(true);
      render();
      panel.focus();
    },
    close() {
      if (!isOpen) return;
      isOpen = false;
      overlay.classList.remove('is-open');
      overlay.setAttribute('inert', '');
      overlay.setAttribute('aria-hidden', 'true');
      if (!host.querySelector('.mui-overlay.is-open')) shell?.removeAttribute('inert');
      lockScroll(false);
      teardownView();
      if (opener && !document.contains(opener)) {
        opener = host.querySelector(side === 'left' ? '[data-mui-focus="menu"]' : '[data-mui-focus="general"]');
      }
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) {
        opener.focus();
      }
      opener = null;
    },
    goto(id, trigger) {
      if (!views[id]) return;
      if (stack[stack.length - 1] === id) return;
      const origin = trigger || document.activeElement;
      returnFocusIds.push(overlay.contains(origin) ? origin?.dataset.muiFocusId : null);
      returnScrollTops.push(body.scrollTop);
      stack.push(id);
      render();
      panel.focus();
    },
    back() {
      if (stack.length > 1) {
        stack.pop();
        const focusId = returnFocusIds.pop();
        const scrollTop = returnScrollTops.pop() ?? 0;
        render();
        const origin = [...body.querySelectorAll('[data-mui-focus-id]')]
          .find((node) => node.dataset.muiFocusId === focusId);
        (origin || panel).focus({ preventScroll: true });
        body.scrollTop = scrollTop;
      } else {
        api.close();
      }
    },
    // Re-renders the current view without touching the navigation stack, so a
    // language/theme refresh keeps every level and "Back" returns one level up.
    refresh() {
      if (!isOpen) return;
      if (!views[stack[stack.length - 1]]) stack = [rootId];
      const focused = overlay.contains(document.activeElement) ? document.activeElement : null;
      const focusId = focused?.dataset.muiFocusId;
      const scrollTop = body.scrollTop;
      render(true);
      if (focused) {
        const match = [...overlay.querySelectorAll('[data-mui-focus-id]')]
          .find((node) => node.dataset.muiFocusId === focusId);
        (match || panel).focus({ preventScroll: true });
      }
      body.scrollTop = scrollTop;
    },
    destroy() {
      document.removeEventListener('keydown', onDocumentKeyDown);
      if (isOpen) {
        overlay.classList.remove('is-open');
        lockScroll(false);
        isOpen = false;
        if (!host.querySelector('.mui-overlay.is-open')) shell?.removeAttribute('inert');
      }
      teardownView();
      overlay.remove();
    },
  };

  let viewCleanup = null;

  function teardownView() {
    const cleanup = viewCleanup;
    viewCleanup = null;
    if (typeof cleanup === 'function') {
      try { cleanup(); } catch (error) { console.error('MAIN_UI: drawer cleanup failed', error); }
    }
  }

  function render(preserveScroll = false) {
    teardownView();
    const viewId = stack[stack.length - 1];
    const view = views[viewId];
    if (!view) return;
    title.textContent = typeof view.title === 'function' ? view.title() : view.title || '';
    backButton.hidden = stack.length < 2;
    backButton.setAttribute('aria-label', t('menu.back'));
    backButton.title = t('menu.back');
    closeButton.setAttribute('aria-label', t('menu.close'));
    closeButton.title = t('menu.close');
    clear(body);
    const result = view.render(body, api);
    viewCleanup = typeof result === 'function' ? result : null;
    // Explicit host IDs win; position is a stable, language-independent
    // fallback for shared controls and duplicate translated labels.
    [...body.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')]
      .forEach((node, index) => {
        if (!node.dataset.muiFocusId) node.dataset.muiFocusId = `${viewId}:control:${index}`;
      });
    if (!preserveScroll) body.scrollTop = 0;
  }

  backButton.addEventListener('click', () => api.back());
  closeButton.addEventListener('click', () => api.close());

  overlay.addEventListener('mousedown', (ev) => {
    if (ev.target === overlay) api.close();
  });
  overlay.addEventListener('click', (ev) => {
    if (ev.target === overlay) ev.preventDefault();
  });

  overlay.addEventListener('keydown', (ev) => {
    handleFocusTrap(ev, panel);
  });

  return api;
}
