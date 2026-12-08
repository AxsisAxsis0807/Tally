// Key capture, normalisation, formatting and conflict detection.
// Key ids are layout independent: modifier order is fixed and the token is the
// KeyboardEvent.code, so numpad keys stay distinct from the number row.

const MODIFIER_CODES = new Set([
  'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight',
  'ShiftLeft', 'ShiftRight', 'MetaLeft', 'MetaRight', 'OSLeft', 'OSRight',
]);

const MODIFIER_ORDER = ['Ctrl', 'Alt', 'Shift', 'Meta'];

const DISPLAY = {
  Escape: 'Esc',
  Space: 'Space',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backspace: 'Backspace',
  Delete: 'Delete',
  Enter: 'Enter',
  Tab: 'Tab',
  Home: 'Home',
  End: 'End',
  PageUp: 'PgUp',
  PageDown: 'PgDn',
  Insert: 'Ins',
  CapsLock: 'Caps',
};

const NUMPAD_DISPLAY = {
  Add: '+',
  Subtract: '-',
  Multiply: '*',
  Divide: '/',
  Decimal: '.',
  Enter: 'Enter',
};

export function isModifierOnlyEvent(ev) {
  return Boolean(ev && MODIFIER_CODES.has(ev.code));
}

// Returns a canonical key id such as "Ctrl+Shift+KeyK", "ArrowUp" or
// "Numpad1", or null when the press only held modifier keys / was composing.
export function eventToKeyId(ev) {
  if (!ev || !ev.code) return null;
  if (isModifierOnlyEvent(ev)) return null;
  if (ev.isComposing || ev.keyCode === 229) return null;
  const parts = [];
  if (ev.ctrlKey) parts.push('Ctrl');
  if (ev.altKey) parts.push('Alt');
  if (ev.shiftKey) parts.push('Shift');
  if (ev.metaKey) parts.push('Meta');
  parts.push(ev.code);
  return parts.join('+');
}

export function keyIdToParts(keyId) {
  if (!keyId) return [];
  return String(keyId).split('+');
}

export function keyIdModifiers(keyId) {
  return keyIdToParts(keyId).filter((part) => MODIFIER_ORDER.includes(part));
}

export function formatKeyId(keyId, t) {
  if (!keyId) return t ? t('keybinds.unset') : '—';
  return keyIdToParts(keyId)
    .map((part) => {
      if (MODIFIER_ORDER.includes(part)) return part;
      if (/^Key[A-Z]$/.test(part)) return part.slice(3);
      if (/^Digit\d$/.test(part)) return part.slice(5);
      if (part.startsWith('Numpad')) {
        const rest = part.slice(6);
        const label = NUMPAD_DISPLAY[rest] || rest;
        const prefix = t ? t('key.numpad') : 'Numpad';
        return label ? `${prefix} ${label}` : prefix;
      }
      if (/^F\d{1,2}$/.test(part)) return part;
      return DISPLAY[part] || part;
    })
    .join(' + ');
}

// Typing in a field, IME composition and auto-repeat must never trigger a
// shortcut.
export function shouldIgnoreKeyEvent(ev, target) {
  if (!ev) return true;
  if (ev.repeat) return true;
  if (ev.isComposing || ev.keyCode === 229) return true;
  const node = target || ev.target;
  if (!node) return false;
  if (node.isContentEditable || (typeof node.closest === 'function' && node.closest('[contenteditable]:not([contenteditable="false"])')) ) return true;
  const tag = node.tagName ? node.tagName.toUpperCase() : '';
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

// Browser and OS shortcuts cannot be promised as controllable tool actions.
// Block the common navigation, tab/window, editing and developer shortcuts.
const RESERVED_CODES = new Set(['Escape', 'Tab', 'F1', 'F3', 'F4', 'F5', 'F6', 'F10', 'F11', 'F12']);
const CTRL_META_CODES = new Set(['KeyA', 'KeyC', 'KeyF', 'KeyL', 'KeyN', 'KeyO', 'KeyP', 'KeyR', 'KeyS', 'KeyT', 'KeyV', 'KeyW', 'KeyX', 'KeyZ', 'Tab', 'Digit0', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9']);
export function isValidKeyId(keyId) {
  if (typeof keyId !== 'string' || keyId.length > 64) return false;
  const parts = keyId.split('+');
  const code = parts.pop();
  if (!code || !/^(Key[A-Z]|Digit[0-9]|Numpad(?:[0-9]|Add|Subtract|Multiply|Divide|Decimal|Enter)|Arrow(?:Up|Down|Left|Right)|F(?:[1-9]|1[0-2])|Space|Enter|Backspace|Delete|Home|End|PageUp|PageDown|Insert|Escape|Tab|Backquote|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Comma|Period|Slash)$/.test(code)) return false;
  return parts.every((part, index) => MODIFIER_ORDER.includes(part) && MODIFIER_ORDER.indexOf(part) === index);
}
export function isReservedKeyId(keyId) {
  if (!isValidKeyId(keyId)) return true;
  const parts = keyId.split('+');
  const code = parts.pop();
  const modifiers = new Set(parts);
  if (RESERVED_CODES.has(code) || (code === 'Backspace' && !parts.length)) return true;
  if ((modifiers.has('Ctrl') || modifiers.has('Meta')) && CTRL_META_CODES.has(code)) return true;
  if (modifiers.has('Alt') && (code === 'F4' || code === 'Tab' || code === 'ArrowLeft' || code === 'ArrowRight')) return true;
  if (modifiers.has('Meta')) return true; // OS-level Meta combinations vary by platform.
  return false;
}
