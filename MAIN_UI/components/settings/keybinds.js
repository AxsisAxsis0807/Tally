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
      capture = null;
    }
    keybinds.setCapturing(false);
  }

  function refresh(focusActionId, errorMessage) {
    stopCapture();
    clear(body);
    build();
    if (focusActionId) {
      const rowEl = body.querySelector(`[data-action="${focusActionId}"]`);
      if (rowEl) {
        if (errorMessage) {
          rowEl.appendChild(el('p', { class: 'mui-note mui-note--error', text: errorMessage, attrs: { role: 'alert' } }));
        }
        const buttonEl = rowEl.querySelector('.mui-keybind-register');
        if (buttonEl) buttonEl.focus();
      }
    }
  }

  function startCapture(action, rowEl) {
    stopCapture();
    keybinds.setCapturing(true);
    rowEl.classList.add('is-capturing');
    const buttonEl = rowEl.querySelector('.mui-keybind-register');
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
        refresh(action.id);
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
        refresh(action.id, t('keybinds.duplicate', { action: resolveActionLabel(result.owner) }));
        return;
      }
      refresh(action.id);
    };

    capture = { onKey, actionId: action.id };
    win.addEventListener('keydown', onKey, true);
    if (buttonEl) buttonEl.disabled = true;
  }

  function actionRow(action) {
    const label = resolveActionLabel(action);
    const keyId = keybinds.getBinding(action.id);
    const rowEl = el('div', { class: 'mui-action-row', dataset: { action: action.id } });

    const keys = el('div', { class: 'mui-keybind-keys' });
    if (keyId) {
      for (const part of formatKeyId(keyId, t).split(' + ')) {
        keys.appendChild(el('kbd', { class: 'mui-kbd', text: part }));
      }
    } else {
      keys.appendChild(el('span', { class: 'mui-keybind-empty', text: t('keybinds.unset') }));
    }

    const registerButton = button(keyId ? t('keybinds.change') : t('keybinds.register'), () => {
      startCapture(action, rowEl);
    });
    registerButton.classList.add('mui-keybind-register');
    registerButton.setAttribute('aria-label', `${keyId ? t('keybinds.change') : t('keybinds.register')}: ${label}`);

    const clearButton = button(t('keybinds.clear'), () => {
      keybinds.clear(action.id);
      refresh(action.id);
    }, { variant: 'ghost' });
    clearButton.classList.add('mui-keybind-clear');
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

    body.append(
      toggleRow({
        label: t('keybinds.enabled'),
        hint: t('keybinds.enabledHint'),
        checked: keybinds.isEnabled(),
        onChange: (value) => keybinds.setEnabled(value),
      }),
      note(t('keybinds.pending')),
      sectionHeading(t('settings.keybinds')),
    );

    if (actions.length === 0) {
      body.appendChild(note(t('general.toolEmpty')));
    } else {
      const list = el('div', { class: 'mui-action-list' });
      for (const action of actions) list.appendChild(actionRow(action));
      body.appendChild(list);
    }

    body.append(
      buttonRow([button(t('keybinds.restore'), () => {
        keybinds.restoreDefaults();
        refresh();
      })]),
      note(t('keybinds.singleNote')),
      note(t('keybinds.osNote')),
    );
  }

  build();
  // Returned to the drawer: an in-flight capture is cancelled when this view
  // is rebuilt (navigation, language change, close).
  return stopCapture;
}
