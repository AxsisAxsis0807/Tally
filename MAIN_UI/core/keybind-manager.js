// Key binding state for the shared settings UI.
// Actions (ids + default keys) come from the host; MAIN_UI never knows what
// they mean. Registration, conflict detection and persistence live here.
import { eventToKeyId, shouldIgnoreKeyEvent, isValidKeyId, isReservedKeyId } from './keys.js';

export function createKeybindManager({ actions = [], store, onChange }) {
  const seenIds = new Set();
  const actionList = actions.map((action, index) => {
    const id = action?.id;
    if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)
      || ['__proto__', 'prototype', 'constructor'].includes(id)) {
      throw new Error(`MAIN_UI: invalid action id at index ${index}`);
    }
    if (seenIds.has(id)) throw new Error(`MAIN_UI: duplicate action id: ${id}`);
    seenIds.add(id);
    return {
      id: action.id,
      labelKey: action.labelKey || '',
      defaultKeys: Array.isArray(action.defaultKeys) ? action.defaultKeys.filter(Boolean) : [],
      handler: action.handler,
    };
  });

  const savedBindings = store.get('keybinds.bindings', {}) || {};
  const bindings = {};
  function safeKey(key, used) {
    return isValidKeyId(key) && !isReservedKeyId(key) && !used.has(key) ? key : null;
  }
  function applyBindings(useSaved) {
    const used = new Set();
    for (const action of actionList) {
      const saved = useSaved && Object.hasOwn(savedBindings, action.id);
      const candidate = saved ? savedBindings[action.id] : action.defaultKeys[0];
      const accepted = safeKey(candidate, used);
      bindings[action.id] = accepted;
      if (accepted) used.add(accepted);
    }
  }
  applyBindings(true);

  let enabled = store.get('keybinds.enabled', true) !== false;
  let capturing = false;

  function persist() {
    store.set({ keybinds: { enabled, bindings: { ...bindings } } });
    if (typeof onChange === 'function') onChange();
  }

  function findConflict(keyId, exceptActionId) {
    return actionList.find((action) => action.id !== exceptActionId && bindings[action.id] === keyId) || null;
  }

  return {
    get actions() {
      return actionList;
    },
    get capturing() {
      return capturing;
    },
    isEnabled() {
      return enabled;
    },
    setEnabled(value) {
      enabled = Boolean(value);
      persist();
    },
    setCapturing(value) {
      capturing = Boolean(value);
    },
    getBinding(actionId) {
      return bindings[actionId] || null;
    },
    getBindings() {
      return { ...bindings };
    },
    defaults() {
      const used = new Set();
      return Object.fromEntries(actionList.map((action) => {
        const key = safeKey(action.defaultKeys[0], used);
        if (key) used.add(key);
        return [action.id, key];
      }));
    },
    // Assigns a key without ever overwriting another action.
    assign(actionId, keyId) {
      const action = actionList.find((entry) => entry.id === actionId);
      if (!action || !isValidKeyId(keyId)) return { status: 'invalid' };
      if (isReservedKeyId(keyId)) return { status: 'reserved' };
      const owner = findConflict(keyId, actionId);
      if (owner) return { status: 'duplicate', owner };
      if (bindings[actionId] === keyId) return { status: 'unchanged' };
      bindings[actionId] = keyId;
      persist();
      return { status: 'ok' };
    },
    clear(actionId) {
      if (!Object.prototype.hasOwnProperty.call(bindings, actionId)) return;
      bindings[actionId] = null;
      persist();
    },
    restoreDefaults() {
      Object.assign(bindings, this.defaults());
      persist();
    },
    // Returns the action a keyboard event should trigger, or null.
    matchEvent(ev) {
      if (!enabled || capturing) return null;
      if (shouldIgnoreKeyEvent(ev, ev.target)) return null;
      const keyId = eventToKeyId(ev);
      if (!keyId) return null;
      return actionList.find((action) => bindings[action.id] === keyId) || null;
    },
  };
}
