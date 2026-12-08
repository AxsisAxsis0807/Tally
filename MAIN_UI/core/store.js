// Versioned, namespaced settings store. Unknown keys in saved data are ignored
// so an older/newer build can never inject structure the UI does not expect.
export const DEFAULT_SETTINGS = {
  language: null, // null -> detected from navigator.language
  theme: null, // null -> OS preference
  keybinds: { enabled: true, bindings: {} },
  broadcast: {
    screenBackground: 'normal', // normal | transparent | green | blue
    // The broadcast background is applied to the normal screen only when the
    // user explicitly asks for it; the normal screen keeps the theme by default.
    applyToNormalView: false,
    panelEnabled: true,
    panelOpacity: 100,
    textColor: '#0F172A',
    textOutline: false,
    sizeScale: 100,
    shadow: false,
    standbyAppear: false,
    autoHide: false,
  },
  sound: { muted: false, volume: 60 },
  animation: { enabled: true },
  integrations: { connected: false },
};

export function storageKey(namespace, version) {
  return `${namespace}:mainui:v${version}`;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function mergeDeep(base, saved) {
  if (!isPlainObject(base)) return saved === undefined ? base : saved;
  if (!isPlainObject(saved)) return base;
  const keys = Object.keys(base);
  // An empty object is an open map (e.g. key bindings): keep the saved keys.
  if (keys.length === 0) return { ...saved };
  const out = { ...base };
  for (const key of keys) {
    if (!(key in saved)) continue;
    out[key] = isPlainObject(base[key]) ? mergeDeep(base[key], saved[key]) : saved[key];
  }
  return out;
}

export function createStore({ namespace, version, storage, defaults = DEFAULT_SETTINGS, onPersistError }) {
  const key = storageKey(namespace, version);
  let state = mergeDeep(defaults, {});
  const listeners = new Set();

  function read() {
    const raw = storage.getItem(key);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (isPlainObject(parsed)) state = mergeDeep(defaults, parsed);
    } catch {
      // Corrupt payload: keep defaults instead of throwing.
    }
  }

  function persist() {
    let ok = false;
    try {
      ok = storage.setItem(key, JSON.stringify(state));
    } catch {
      ok = false;
    }
    // The value is still applied in memory, but the caller must be able to
    // tell the user that nothing was written to the browser.
    if (!ok && typeof onPersistError === 'function') {
      try {
        onPersistError();
      } catch {
        // A failing listener must never break the settings update.
      }
    }
    return ok;
  }

  read();

  return {
    key,
    get state() {
      return state;
    },
    get(path, fallbackValue) {
      if (!path) return state;
      let cursor = state;
      for (const part of path.split('.')) {
        if (cursor === null || cursor === undefined || typeof cursor !== 'object') return fallbackValue;
        cursor = cursor[part];
      }
      return cursor === undefined ? fallbackValue : cursor;
    },
    set(patch) {
      if (!isPlainObject(patch)) return false;
      state = mergeDeep(state, patch);
      const ok = persist();
      listeners.forEach((fn) => fn(state));
      return ok;
    },
    update(path, value) {
      const parts = path.split('.');
      const patch = {};
      let cursor = patch;
      parts.forEach((part, index) => {
        if (index === parts.length - 1) cursor[part] = value;
        else {
          cursor[part] = {};
          cursor = cursor[part];
        }
      });
      return this.set(patch);
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    reload: read,
  };
}
