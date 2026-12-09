// A failed write must not hide readable persisted values. Pending writes stay
// in memory per key until that key can be saved successfully.
export function createSafeStorage(win) {
  const pending = new Map();
  let backing = null;
  let readable = false;
  let writable = false;
  try { backing = win?.localStorage || null; } catch { /* blocked storage */ }
  if (backing) {
    const probe = `__mui_probe_${Math.random().toString(36).slice(2)}__`;
    try { backing.getItem(probe); readable = true; } catch { /* unreadable */ }
    try {
      backing.setItem(probe, '1');
      backing.removeItem(probe);
      writable = true;
    } catch { /* full or blocked for writes */ }
  }

  return {
    get available() { return readable && writable; },
    get readable() { return readable; },
    get writable() { return writable; },
    // The store needs an explicit read result: null means a confirmed missing
    // key, while ok:false means existing data may be hidden by an outage.
    readItem(key) {
      if (!backing) return { ok: false, value: null };
      try { const value = backing.getItem(key); readable = true; return { ok: true, value }; }
      catch { readable = false; return { ok: false, value: null }; }
    },
    getItem(key) {
      if (pending.has(key)) return pending.get(key);
      return this.readItem(key).value;
    },
    setItem(key, value) {
      if (backing) {
        try {
          backing.setItem(key, value);
          writable = true;
          pending.delete(key);
          return true;
        } catch { writable = false; }
      }
      pending.set(key, value);
      return false;
    },
    removeItem(key) {
      if (backing) {
        try { backing.removeItem(key); pending.delete(key); writable = true; return true; }
        catch { writable = false; }
      }
      pending.set(key, null);
      return false;
    },
  };
}
