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
  // Keep the schema separate from the caller's objects before freezing states.
  defaults = structuredClone(defaults);
  arrayItems = structuredClone(arrayItems);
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
  function invalidPath(value, path = '', depth = 0, ancestors = new WeakSet()) {
    if (depth > MAX_DEPTH || !allowed(path, value)) return path || '<root>';
    if (value === null || typeof value !== 'object') {
      return typeof value === 'undefined' || typeof value === 'function' || typeof value === 'symbol'
        || typeof value === 'bigint' || typeof value === 'number' && !Number.isFinite(value)
        ? path || '<root>' : null;
    }
    if (!Array.isArray(value) && !isPlainObject(value)) return path || '<root>';
    if (ancestors.has(value)) return path || '<root>';
    ancestors.add(value);
    const entries = Object.entries(value);
    if (entries.length > MAX_ENTRIES) return path || '<root>';
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) {
        if (!Object.hasOwn(value, i)) return path ? `${path}.${i}` : String(i);
      }
    }
    for (const [entry, child] of entries) {
      if (!Array.isArray(value) && !safeKey(entry)) return path ? `${path}.${entry}` : entry;
      const childPath = path ? `${path}.${entry}` : entry;
      const invalid = invalidPath(child, childPath, depth + 1, ancestors);
      if (invalid) return invalid;
    }
    ancestors.delete(value);
    return null;
  }
  function requireDefault(value, path = '') {
    const bad = invalidPath(value, path);
    if (bad) throw new Error(`MAIN_UI: invalid default at ${bad}`);
  }
  requireDefault(defaults);
  for (const [path, template] of Object.entries(arrayItems)) {
    if (!/^[a-zA-Z0-9_*.-]+$/.test(path)) throw new Error(`MAIN_UI: invalid array item path ${path}`);
    requireDefault(template, `${path.replaceAll('*', '0')}.0`);
  }
  function finalize(base, result, path) {
    if (!invalidPath(result, path)) return result;
    // A cross-field rule may turn false only after a child is normalized.
    // Revert the smallest changed part that restores the invariant.
    if (Array.isArray(result)) {
      for (let i = 0; i < result.length; i++) {
        const fallback = i < base.length ? base[i] : base.length ? base[0] : itemTemplate(path);
        const trial = result.slice();
        if (fallback === undefined) trial.splice(i, 1);
        else trial[i] = fallback;
        if (!invalidPath(trial, path)) return trial;
        if (i >= base.length) {
          const withoutExtra = result.slice();
          withoutExtra.splice(i, 1);
          // A removal may change every following index, so validate the
          // complete shifted array before accepting it.
          if (!invalidPath(withoutExtra, path)) return withoutExtra;
        }
      }
    } else if (isPlainObject(result)) {
      for (const entry of Object.keys(base)) {
        const trial = { ...result, [entry]: base[entry] };
        if (!invalidPath(trial, path)) return trial;
      }
    }
    requireDefault(base, path);
    return base;
  }
  function freeze(value, seen = new WeakSet()) {
    if (!value || typeof value !== 'object' || seen.has(value)) return value;
    seen.add(value);
    for (const child of Object.values(value)) freeze(child, seen);
    return Object.freeze(value);
  }
  function sanitize(base, input, path = '', depth = 0) {
    if (depth > MAX_DEPTH) { requireDefault(base, path); return base; }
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
      return finalize(base, result, path);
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
        return finalize(base, result, path);
      }
      for (const entry of keys) {
        if (!safeKey(entry)) continue;
        const entryPath = path ? `${path}.${entry}` : entry;
        result[entry] = sanitize(base[entry], Object.hasOwn(source, entry) ? source[entry] : undefined, entryPath, depth + 1);
      }
      return finalize(base, result, path);
    }
    if (input === undefined) { requireDefault(base, path); return base; }
    if (base === null) {
      // The shared nullable language/theme fields explicitly allow known strings.
      if (isShared && (path === 'language' || path === 'theme')) return input === null || typeof input === 'string' ? input : null;
      return input === null ? null : base;
    }
    if (typeof input !== typeof base || input === null || typeof input === 'object') { requireDefault(base, path); return base; }
    if (typeof input === 'number' && !Number.isFinite(input)) { requireDefault(base, path); return base; }
    return input;
  }

  let state = freeze(sanitize(defaults, undefined));
  let dirty = false;
  let unresolved = false;
  let readStatus = 'missing';
  const journal = [];
  const listeners = new Set();
  function notify() {
    for (const fn of listeners) {
      try { fn(state); } catch (error) { console.error('MAIN_UI: store subscriber failed', error); }
    }
  }
  function notifySaveFailure() {
    if (typeof onPersistError === 'function') {
      try { onPersistError(); } catch { /* notification cannot break updates */ }
    }
  }
  function persist() {
    let ok = false;
    try { ok = storage.setItem(key, JSON.stringify(state)) !== false; } catch { /* unavailable */ }
    dirty = !ok;
    if (ok) readStatus = 'ok';
    else notifySaveFailure();
    return ok;
  }
  function commit(next) {
    state = freeze(next);
    const ok = persist();
    notify();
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
  function applySet(current, patch) {
    return sanitize(defaults, merge(defaults, current, patch));
  }
  function applyUpdate(current, path, value) {
    const parts = String(path).split('.');
    if (!parts.length || parts.some((part) => !safeKey(part))) return null;
    const parentParts = parts.slice(0, -1);
    const parentTemplate = parentParts.length ? templateAt(parentParts) : defaults;
    const leafTemplate = templateAt(parts);
    if (leafTemplate === undefined && !isPlainObject(parentTemplate)) return null;
    if (leafTemplate === undefined && Object.keys(parentTemplate).length) return null;
    const next = structuredClone(current);
    let cursor = next;
    for (let index = 0; index < parentParts.length; index++) {
      const part = parentParts[index];
      if (Array.isArray(cursor)) {
        if (!/^\d+$/.test(part) || Number(part) >= MAX_ENTRIES) return null;
        while (cursor.length <= Number(part)) {
          const position = cursor.length;
          const template = templateAt([...parentParts.slice(0, index), String(position)]);
          if (template === undefined) return null;
          // The caller may make this new item valid with the leaf assignment
          // below, so validate only the completed candidate.
          cursor.push(structuredClone(template));
        }
      }
      if (!cursor || typeof cursor !== 'object' || !Object.hasOwn(cursor, part)) return null;
      cursor = cursor[part];
    }
    const leaf = parts.at(-1);
    if (Array.isArray(cursor) && (!/^\d+$/.test(leaf) || Number(leaf) >= MAX_ENTRIES)) return null;
    cursor[leaf] = value;
    return sanitize(defaults, next);
  }
  function read() {
    // A failed write is newer than disk. Do not replace it with an old copy.
    if (dirty && !unresolved) return false;
    let result;
    try {
      result = typeof storage.readItem === 'function' ? storage.readItem(key)
        : { ok: true, value: storage.getItem(key) };
    } catch { result = { ok: false, value: null }; }
    if (!result.ok) { unresolved = true; readStatus = 'unavailable'; return false; }
    let base = sanitize(defaults, undefined);
    let status = 'missing';
    if (result.value !== null && result.value !== undefined) {
      let parsed;
      try { parsed = JSON.parse(result.value); } catch { status = 'corrupt'; }
      if (parsed !== undefined) {
        if (isPlainObject(parsed)) { base = sanitize(defaults, parsed); status = 'ok'; }
        else status = 'corrupt';
      }
    }
    for (const operation of journal) {
      const next = operation.kind === 'set' ? applySet(base, operation.patch)
        : applyUpdate(base, operation.path, operation.value);
      if (next !== null) base = next;
    }
    state = freeze(base);
    unresolved = false;
    readStatus = status;
    if (journal.length) {
      journal.length = 0;
      const saved = persist();
      notify();
      return saved;
    }
    return true;
  }
  read();
  return {
    key,
    get readStatus() { return readStatus; },
    get hasPendingChanges() { return dirty || unresolved && journal.length > 0; },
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
      if (unresolved) read();
      if (unresolved) {
        let snapshot;
        try { snapshot = structuredClone(patch); } catch { return false; }
        state = freeze(applySet(state, snapshot));
        journal.push({ kind: 'set', patch: snapshot });
        notifySaveFailure();
        notify();
        return false;
      }
      return commit(applySet(state, patch));
    },
    update(path, value) {
      if (unresolved) read();
      let snapshot;
      try { snapshot = structuredClone(value); } catch { return false; }
      const next = applyUpdate(state, path, snapshot);
      if (next === null) return false;
      if (unresolved) {
        state = freeze(next);
        journal.push({ kind: 'update', path: String(path), value: snapshot });
        notifySaveFailure();
        notify();
        return false;
      }
      return commit(next);
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    reload: read,
  };
}
