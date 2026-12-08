// Key binding state for the shared settings UI.
// Actions (ids + default keys) come from the host; MAIN_UI never knows what
// they mean. Registration, conflict detection and persistence live here.
import { eventToKeyId, shouldIgnoreKeyEvent } from './keys.js';

export function createKeybindManager({ actions = [], store, onChange }) {
  const actionList = actions
    .filter((action) => action && action.id)
    .map((action) => ({
      id: action.id,
      labelKey: action.labelKey || '',
      defaultKeys: Array.isArray(action.defaultKeys) ? action.defaultKeys.filter(Boolean) : [],
      handler: action.handler,
    }));

  const savedBindings = store.get('keybinds.bindings', {}) || {};
  const bindings = {};
  for (const action of actionList) {
    const hasSaved = Object.prototype.hasOwnProperty.call(savedBindings, action.id);
    if (hasSaved) {
      bindings[action.id] = typeof savedBindings[action.id] === 'string' ? savedBindings[action.id] : null;
    } else {
      bindings[action.id] = action.defaultKeys[0] || null;
    }
  }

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
      return Object.fromEntries(actionList.map((action) => [action.id, action.defaultKeys[0] || null]));
    },
    // Assigns a key without ever overwriting another action.
    assign(actionId, keyId) {
      const action = actionList.find((entry) => entry.id === actionId);
      if (!action || !keyId) return { status: 'invalid' };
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
      for (const action of actionList) bindings[action.id] = action.defaultKeys[0] || null;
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
