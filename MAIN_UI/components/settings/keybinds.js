// Key binding settings: real capture, duplicate rejection, clear, restore and
// persistence. No tool-specific handling exists here.
import { el, clear } from '../../core/dom.js';
import { eventToKeyId, formatKeyId, isReservedKeyId } from '../../core/keys.js';
import { row, note, button, buttonRow, toggleRow, sectionHeading } from '../controls.js';

export function renderKeybinds(body, ctx) {
  const { t, keybinds, resolveActionLabel } = ctx;
  const win = globalThis.window;
  let capture = null;

  function stopCapture() {
    if (capture) {
      win.removeEventListener('keydown', capture.onKey, true);
      capture.rowEl.classList.remove('is-capturing');
      capture.hint.remove();
      capture.buttonEl.textContent = capture.label;
      capture.buttonEl.disabled = false;
      capture = null;
    }
    keybinds.setCapturing(false);
  }

  function refresh(focusId, errorMessage, fallbackId) {
    const scrollTop = body.scrollTop;
    stopCapture();
    clear(body);
    build();
    const controls = [...body.querySelectorAll('[data-mui-focus-id]')];
    const focused = controls.find((node) => node.dataset.muiFocusId === focusId);
    if (errorMessage && focused) {
      focused.closest('.mui-action-row')?.appendChild(el('p', {
        class: 'mui-note mui-note--error', text: errorMessage, attrs: { role: 'alert' },
      }));
    }
    const fallback = controls.find((node) => node.dataset.muiFocusId === fallbackId);
    const target = focused && !focused.disabled ? focused : fallback;
    target?.focus({ preventScroll: true });
    body.scrollTop = scrollTop;
  }

  function startCapture(action, rowEl, registerId) {
    stopCapture();
    keybinds.setCapturing(true);
    rowEl.classList.add('is-capturing');
    const buttonEl = rowEl.querySelector('.mui-keybind-register');
    const label = buttonEl.textContent;
    const hint = el('p', { class: 'mui-note mui-note--capture', text: t('keybinds.captureActive') });
    rowEl.appendChild(hint);
    if (buttonEl) {
      buttonEl.textContent = t('keybinds.press');
      buttonEl.disabled = true;
    }

    const onKey = (ev) => {
      // Let the browser/OS keep shortcuts that this page cannot own.
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        refresh(registerId);
        return;
      }
      const candidate = eventToKeyId(ev);
      if (candidate && isReservedKeyId(candidate)) {
        hint.textContent = t('keybinds.reserved');
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      // Auto-repeat from a held key must not register anything; only the first
      // press counts. IME composition and modifier-only presses are already
      // rejected by eventToKeyId().
      if (ev.repeat) return;
      const pressed = candidate;
      if (!pressed) {
        hint.textContent = t('keybinds.modifierOnly');
        return;
      }
      const result = keybinds.assign(action.id, pressed);
      if (result.status === 'reserved' || result.status === 'invalid') {
        hint.textContent = t('keybinds.reserved');
        return;
      }
      if (result.status === 'duplicate') {
        refresh(registerId, t('keybinds.duplicate', { action: resolveActionLabel(result.owner) }));
        return;
      }
      refresh(registerId);
    };

    capture = { onKey, actionId: action.id, rowEl, buttonEl, hint, label };
    win.addEventListener('keydown', onKey, true);
    if (buttonEl) buttonEl.disabled = true;
  }

  function actionRow(action, index) {
    const label = resolveActionLabel(action);
    const keyId = keybinds.getBinding(action.id);
    const rowEl = el('div', { class: 'mui-action-row', dataset: { action: action.id } });
    const registerId = `keybinds:action:${index}:register`;
    const clearId = `keybinds:action:${index}:clear`;

    const keys = el('div', { class: 'mui-keybind-keys' });
    if (keyId) {
      for (const part of formatKeyId(keyId, t).split(' + ')) {
        keys.appendChild(el('kbd', { class: 'mui-kbd', text: part }));
      }
    } else {
      keys.appendChild(el('span', { class: 'mui-keybind-empty', text: t('keybinds.unset') }));
    }

    const registerButton = button(keyId ? t('keybinds.change') : t('keybinds.register'), () => {
      startCapture(action, rowEl, registerId);
    });
    registerButton.classList.add('mui-keybind-register');
    registerButton.dataset.muiFocusId = registerId;
    registerButton.setAttribute('aria-label', `${keyId ? t('keybinds.change') : t('keybinds.register')}: ${label}`);

    const clearButton = button(t('keybinds.clear'), () => {
      keybinds.clear(action.id);
      refresh(clearId, null, registerId);
    }, { variant: 'ghost' });
    clearButton.classList.add('mui-keybind-clear');
    clearButton.dataset.muiFocusId = clearId;
    clearButton.setAttribute('aria-label', `${t('keybinds.clear')}: ${label}`);
    if (!keyId) clearButton.disabled = true;

    rowEl.append(
      el('div', { class: 'mui-action-row__head' }, [
        el('span', { class: 'mui-action-row__label', text: label }),
        keys,
      ]),
      el('div', { class: 'mui-action-row__actions' }, [registerButton, clearButton]),
    );
    return rowEl;
  }

  function build() {
    const actions = keybinds.actions;
    const enabledRow = toggleRow({
      label: t('keybinds.enabled'),
      hint: t('keybinds.enabledHint'),
      checked: keybinds.isEnabled(),
      onChange: (value) => keybinds.setEnabled(value),
    });
    enabledRow.querySelector('.mui-switch').dataset.muiFocusId = 'keybinds:enabled';

    body.append(
      enabledRow,
      note(t('keybinds.pending')),
      sectionHeading(t('settings.keybinds')),
    );

    if (actions.length === 0) {
      body.appendChild(note(t('general.toolEmpty')));
    } else {
      const list = el('div', { class: 'mui-action-list' });
      for (const [index, action] of actions.entries()) list.appendChild(actionRow(action, index));
      body.appendChild(list);
    }

    const restoreButton = button(t('keybinds.restore'), () => {
      keybinds.restoreDefaults();
      refresh('keybinds:restore');
    });
    restoreButton.dataset.muiFocusId = 'keybinds:restore';
    body.append(
      buttonRow([restoreButton]),
      note(t('keybinds.singleNote')),
      note(t('keybinds.osNote')),
    );
  }

  build();
  // Returned to the drawer: an in-flight capture is cancelled when this view
  // is rebuilt (navigation, language change, close).
  return stopCapture;
}
