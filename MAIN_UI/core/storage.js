// Safe localStorage wrapper: a blocked or full storage must never crash the UI.
export function createSafeStorage(win) {
  const fallback = new Map();
  let backing = null;
  try {
    const candidate = win && win.localStorage;
    if (candidate) {
      const probe = '__mui_probe__';
      candidate.setItem(probe, '1');
      candidate.removeItem(probe);
      backing = candidate;
    }
  } catch {
    backing = null;
  }

  return {
    available: Boolean(backing),
    getItem(key) {
      try {
        if (backing) return backing.getItem(key);
      } catch {
        backing = null;
      }
      return fallback.has(key) ? fallback.get(key) : null;
    },
    setItem(key, value) {
      try {
        if (backing) {
          backing.setItem(key, value);
          return true;
        }
      } catch {
        backing = null;
      }
      fallback.set(key, value);
      return false;
    },
    removeItem(key) {
      try {
        if (backing) backing.removeItem(key);
      } catch {
        backing = null;
      }
      fallback.delete(key);
    },
  };
}
