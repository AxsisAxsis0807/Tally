import { isValidKeyId, isReservedKeyId } from './keys.js';
// Versioned settings stores. Each field is validated independently so a bad
// saved field cannot erase unrelated preferences.
export const DEFAULT_SETTINGS = {
  language: null,
  theme: null,
  keybinds: { enabled: true, bindings: {} },
  broadcast: {
    screenBackground: 'normal', applyToNormalView: false,
    panelEnabled: true, panelOpacity: 100, textColor: '#0F172A',
    textOutline: false, sizeScale: 100, shadow: false,
    standbyAppear: false, autoHide: false,
  },
  sound: { muted: false, volume: 60 },
  animation: { enabled: true },
  integrations: { connected: false },
};

export function storageKey(namespace, version, kind = 'mainui') {
  return `${namespace}:${kind}:v${version}`;
}

const blocked = new Set(['__proto__', 'prototype', 'constructor']);
const plain = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
  && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const safeKey = (key) => !blocked.has(key) && /^[a-zA-Z0-9_-]{1,80}$/.test(key);

function validShared(path, value) {
  if (path === 'language') return value === null || ['ja', 'en', 'ko', 'zh', 'es'].includes(value);
  if (path === 'theme') return value === null || ['light', 'dark'].includes(value);
  if (path === 'broadcast.screenBackground') return ['normal', 'transparent', 'green', 'blue'].includes(value);
  if (path === 'broadcast.textColor') return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
  if (path === 'broadcast.panelOpacity' || path === 'sound.volume') return Number.isInteger(value) && value >= 0 && value <= 100;
  if (path === 'broadcast.sizeScale') return Number.isInteger(value) && value >= 50 && value <= 200;
  if (path.startsWith('keybinds.bindings.')) return value === null || (typeof value === 'string' && isValidKeyId(value) && !isReservedKeyId(value));
  return true;
}

function sanitize(base, input, path = '', validate = validShared) {
  if (plain(base)) {
    const result = {};
    if (!plain(input)) input = {};
    const keys = Object.keys(base);
    // Empty defaults represent an open map, used by key bindings and tool data.
    if (!keys.length) {
      for (const [key, value] of Object.entries(input)) {
        if (!safeKey(key) || !validate(path ? `${path}.${key}` : key, value)) continue;
        if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) result[key] = value;
      }
      return result;
    }
    for (const key of keys) {
      if (!safeKey(key)) continue;
      const nextPath = path ? `${path}.${key}` : key;
      result[key] = sanitize(base[key], Object.hasOwn(input, key) ? input[key] : undefined, nextPath, validate);
    }
    return result;
  }
  if (input === undefined || !validate(path, input)) return base;
  if (base === null) return input === null || typeof input === 'string' ? input : base;
  return typeof input === typeof base && Number.isFinite(input === null ? 0 : typeof input === 'number' ? input : 0) ? input : base;
}

export function createStore({ namespace, version, storage, defaults = DEFAULT_SETTINGS, kind = 'mainui', validate = validShared, onPersistError }) {
  const key = storageKey(namespace, version, kind);
  let state = sanitize(defaults, {}, '', validate);
  const listeners = new Set();
  function read() {
    let raw;
    try { raw = storage.getItem(key); } catch { return; }
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (plain(parsed)) state = sanitize(defaults, parsed, '', validate);
    } catch { /* A broken JSON payload leaves defaults intact. */ }
  }
  function persist() {
    let ok = false;
    try { ok = storage.setItem(key, JSON.stringify(state)) !== false; } catch { /* unavailable */ }
    if (!ok && typeof onPersistError === 'function') {
      try { onPersistError(); } catch { /* notification is optional */ }
    }
    return ok;
  }
  read();
  return {
    key,
    get state() { return state; },
    get(path, fallbackValue) {
      if (!path) return state;
      let cursor = state;
      for (const part of path.split('.')) {
        if (!safeKey(part) || cursor === null || cursor === undefined || typeof cursor !== 'object' || !Object.hasOwn(cursor, part)) return fallbackValue;
        cursor = cursor[part];
      }
      return cursor;
    },
    set(patch) {
      if (!plain(patch)) return false;
      // Validate the patch against defaults, then merge only paths supplied by
      // the caller; invalid values resolve to the field default.
      const merge = (base, current, next, path = '') => {
        if (!plain(base) || !plain(next)) return sanitize(base, next, path, validate);
        if (!Object.keys(base).length) return sanitize(base, { ...current, ...next }, path, validate);
        const out = { ...current };
        for (const key of Object.keys(base)) {
          if (!Object.hasOwn(next, key)) continue;
          out[key] = merge(base[key], current[key], next[key], path ? `${path}.${key}` : key);
        }
        return out;
      };
      state = merge(defaults, state, patch);
      const ok = persist();
      listeners.forEach((fn) => fn(state));
      return ok;
    },
    update(path, value) {
      const parts = String(path).split('.');
      if (!parts.length || parts.some((part) => !safeKey(part))) return false;
      const patch = {};
      let cursor = patch;
      parts.forEach((part, index) => {
        if (index === parts.length - 1) cursor[part] = value;
        else { cursor[part] = {}; cursor = cursor[part]; }
      });
      return this.set(patch);
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    reload: read,
  };
}
