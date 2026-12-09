import { isValidKeyId, isReservedKeyId } from './keys.js';

// Versioned stores validate each field independently, including array items.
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
const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
  && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const safeKey = (key) => !blocked.has(key) && /^[a-zA-Z0-9_-]{1,80}$/.test(key);
const MAX_DEPTH = 32;
const MAX_ENTRIES = 10000;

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

export function createStore({ namespace, version, storage, defaults = DEFAULT_SETTINGS, kind = 'mainui',
  validate = validShared, arrayItems = {}, onPersistError }) {
  const key = storageKey(namespace, version, kind);
  const isShared = kind === 'mainui';
  const itemTemplate = (path) => {
    if (Object.hasOwn(arrayItems, path)) return arrayItems[path];
    const wildcard = path.replace(/\.\d+(?=\.|$)/g, '.*');
    return Object.hasOwn(arrayItems, wildcard) ? arrayItems[wildcard] : undefined;
  };
  function allowed(path, value) {
    try { return validate(path, value) !== false; } catch { return false; }
  }
  function sanitize(base, input, path = '', depth = 0) {
    if (depth > MAX_DEPTH) return base;
    if (input !== undefined && !allowed(path, input)) input = undefined;
    if (Array.isArray(base)) {
      // Bound pathological payloads while keeping the healthy leading items.
      const source = Array.isArray(input) ? input.slice(0, MAX_ENTRIES) : base;
      const result = [];
      for (let index = 0; index < source.length; index++) {
        const template = index < base.length ? base[index] : base.length ? base[0] : itemTemplate(path);
        if (template === undefined) continue; // An empty array needs an item schema.
        result.push(sanitize(template, source[index], path ? `${path}.${index}` : String(index), depth + 1));
      }
      return result;
    }
    if (isPlainObject(base)) {
      const source = isPlainObject(input) ? input : {};
      const result = {};
      const keys = Object.keys(base);
      if (!keys.length) { // Open map: primitive values only (key bindings).
        for (const [entry, value] of Object.entries(source).slice(0, MAX_ENTRIES)) {
          const entryPath = path ? `${path}.${entry}` : entry;
          if (safeKey(entry) && allowed(entryPath, value) &&
            (value === null || typeof value === 'string' || typeof value === 'boolean' ||
              (typeof value === 'number' && Number.isFinite(value)))) result[entry] = value;
        }
        return result;
      }
      for (const entry of keys) {
        if (!safeKey(entry)) continue;
        const entryPath = path ? `${path}.${entry}` : entry;
        result[entry] = sanitize(base[entry], Object.hasOwn(source, entry) ? source[entry] : undefined, entryPath, depth + 1);
      }
      return result;
    }
    if (input === undefined) return base;
    if (base === null) {
      // The shared nullable language/theme fields explicitly allow known strings.
      if (isShared && (path === 'language' || path === 'theme')) return input === null || typeof input === 'string' ? input : null;
      return input === null ? null : base;
    }
    if (typeof input !== typeof base || input === null || typeof input === 'object') return base;
    if (typeof input === 'number' && !Number.isFinite(input)) return base;
    return input;
  }

  let state = sanitize(defaults, undefined);
  const listeners = new Set();
  function read() {
    let raw;
    try { raw = storage.getItem(key); } catch { return; }
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (isPlainObject(parsed)) state = sanitize(defaults, parsed);
    } catch { /* Corrupt JSON leaves the current safe state intact. */ }
  }
  function persist() {
    let ok = false;
    try { ok = storage.setItem(key, JSON.stringify(state)) !== false; } catch { /* unavailable */ }
    if (!ok && typeof onPersistError === 'function') {
      try { onPersistError(); } catch { /* notification cannot break updates */ }
    }
    return ok;
  }
  function commit(next) {
    state = next;
    const ok = persist();
    listeners.forEach((fn) => fn(state));
    return ok;
  }
  // Build the candidate without validating intermediate fields. Every write
  // then passes through the same sanitizer as initial load, reload and update.
  function merge(base, current, patch, depth = 0) {
    if (depth > MAX_DEPTH) return current;
    if (Array.isArray(base) || !isPlainObject(base) || !isPlainObject(patch)) return patch;
    if (!Object.keys(base).length) return { ...current, ...patch };
    const result = { ...current };
    for (const entry of Object.keys(base)) {
      if (!Object.hasOwn(patch, entry) || !safeKey(entry)) continue;
      result[entry] = merge(base[entry], current[entry], patch[entry], depth + 1);
    }
    return result;
  }
  function templateAt(parts) {
    let template = defaults;
    let path = '';
    for (const part of parts) {
      if (!safeKey(part)) return undefined;
      if (Array.isArray(template)) {
        if (!/^\d+$/.test(part) || Number(part) >= MAX_ENTRIES) return undefined;
        template = Number(part) < template.length ? template[Number(part)]
          : template.length ? template[0] : itemTemplate(path);
      } else if (isPlainObject(template)) {
        if (!Object.hasOwn(template, part)) return undefined;
        template = template[part];
      } else return undefined;
      path = path ? `${path}.${part}` : part;
    }
    return template;
  }
  read();
  return {
    key,
    get state() { return state; },
    get(path, fallbackValue) {
      if (!path) return state;
      let cursor = state;
      for (const part of String(path).split('.')) {
        if (!safeKey(part) || cursor === null || cursor === undefined || typeof cursor !== 'object' || !Object.hasOwn(cursor, part)) return fallbackValue;
        cursor = cursor[part];
      }
      return cursor;
    },
    set(patch) {
      if (!isPlainObject(patch)) return false;
      return commit(sanitize(defaults, merge(defaults, state, patch)));
    },
    update(path, value) {
      const parts = String(path).split('.');
      if (!parts.length || parts.some((part) => !safeKey(part))) return false;
      const parentParts = parts.slice(0, -1);
      const parentTemplate = parentParts.length ? templateAt(parentParts) : defaults;
      const leafTemplate = templateAt(parts);
      if (leafTemplate === undefined && !isPlainObject(parentTemplate)) return false;
      if (leafTemplate === undefined && Object.keys(parentTemplate).length) return false;
      const next = JSON.parse(JSON.stringify(state));
      let cursor = next;
      for (let index = 0; index < parentParts.length; index++) {
        const part = parentParts[index];
        if (Array.isArray(cursor) && !/^\d+$/.test(part)) return false;
        if (!Object.hasOwn(cursor, part)) return false;
        cursor = cursor[part];
      }
      const leaf = parts.at(-1);
      if (Array.isArray(cursor) && (!/^\d+$/.test(leaf) || Number(leaf) >= MAX_ENTRIES)) return false;
      cursor[leaf] = value;
      return commit(sanitize(defaults, next));
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    reload: read,
  };
}
