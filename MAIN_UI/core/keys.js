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
  if (node.isContentEditable) return true;
  const tag = node.tagName ? node.tagName.toUpperCase() : '';
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}
