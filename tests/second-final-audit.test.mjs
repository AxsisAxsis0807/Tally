import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createStore } from '../MAIN_UI/core/store.js';
import { createSafeStorage } from '../MAIN_UI/core/storage.js';
import { createKeybindManager } from '../MAIN_UI/core/keybind-manager.js';
import { handleFocusTrap, focusableWithin } from '../MAIN_UI/core/a11y.js';
import { createMainUI } from '../MAIN_UI/index.js';

function memory(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { data, getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value); return true; }, removeItem: (key) => data.delete(key) };
}
function failingReads(initial = {}) {
  const saved = memory(initial);
  let readable = false;
  let writable = true;
  let writes = 0;
  const storage = createSafeStorage({ localStorage: {
    getItem(key) { if (!readable) throw new Error('read blocked'); return saved.getItem(key); },
    setItem(key, value) { if (!writable) throw new Error('write blocked'); writes++; saved.setItem(key, value); },
    removeItem: saved.removeItem,
  } });
  return { saved, storage, setReadable: (value) => { readable = value; },
    setWritable: (value) => { writable = value; }, get writes() { return writes; } };
}
function dom() {
  const window = new JSDOM('<!doctype html><html><body><button id="outside">outside</button><div id="app"></div></body></html>', {
    url: 'http://localhost/', pretendToBeVisual: true,
  }).window;
  globalThis.window = window; globalThis.document = window.document;
  return window;
}

// These four cases were recorded before implementation: all four failed.
test('AUD-19 invalid primitive, nested, array and item defaults identify their path', () => {
  const make = (defaults, validate, arrayItems = {}) => () => createStore({ namespace: 'bad', version: 1,
    kind: 'tool', storage: memory(), defaults, validate, arrayItems });
  assert.throws(make({ settings: { volume: -1 } }, (p, v) => p !== 'settings.volume' || v >= 0), /settings\.volume/);
  assert.throws(make({ rows: [{ volume: -1 }] }, (p, v) => p !== 'rows.0.volume' || v >= 0), /rows\.0\.volume/);
  assert.throws(make({ rows: [] }, (p, v) => p !== 'rows.0.volume' || v >= 0, { rows: { volume: -1 } }), /rows\.0\.volume/);
});

test('AUD-20 unreadable saved data is never overwritten by a partial edit', () => {
  const disk = failingReads({ 'demo:tool:v3': JSON.stringify({ n: 9, label: 'saved', nested: { left: 7, right: 8 } }) });
  const store = createStore({ namespace: 'demo', version: 3, kind: 'tool', storage: disk.storage,
    defaults: { n: 1, label: 'default', nested: { left: 0, right: 0 } } });
  assert.equal(store.set({ n: 10 }), false);
  assert.equal(disk.saved.getItem(store.key), JSON.stringify({ n: 9, label: 'saved', nested: { left: 7, right: 8 } }));
  disk.setReadable(true);
  store.reload();
  assert.deepEqual(store.state, { n: 10, label: 'saved', nested: { left: 7, right: 8 } });
  assert.deepEqual(JSON.parse(disk.saved.getItem(store.key)), store.state);
});

test('AUD-21 action definitions and inherited names cannot corrupt bindings', () => {
  const source = [{ id: 'first', defaultKeys: ['KeyJ'], handler() {} }, { id: 'second', defaultKeys: ['KeyK'], handler() {} }];
  const keys = createKeybindManager({ actions: source, store: createStore({ namespace: 'demo', version: 1, storage: memory() }) });
  assert.throws(() => { keys.actions[1].id = 'first'; }, TypeError);
  assert.throws(() => { keys.actions[0].defaultKeys[0] = 'KeyX'; }, TypeError);
  assert.throws(() => { keys.actions.push({ id: 'third' }); }, TypeError);
  source[0].id = 'changed'; source[0].defaultKeys[0] = 'KeyZ';
  assert.equal(keys.getBinding('first'), 'KeyJ');
  assert.equal(keys.getBinding('toString'), null);
  assert.equal(keys.getBinding('__proto__'), null);
});

test('AUD-22 panel focus traps initial Shift+Tab to the last usable control', () => {
  const win = dom();
  const panel = win.document.createElement('div'); panel.tabIndex = -1;
  panel.innerHTML = '<button id="first">first</button><button hidden>hidden</button><button disabled>disabled</button><button id="last">last</button>';
  win.document.body.append(panel);
  panel.focus();
  const event = new win.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
  assert.equal(handleFocusTrap(event, panel), true);
  assert.equal(win.document.activeElement.id, 'last');
  assert.equal(event.defaultPrevented, true);
  assert.deepEqual(focusableWithin(panel).map((node) => node.id), ['first', 'last']);
});

test('AUD-19 validates every default leaf, index-specific fallback and nested templates', () => {
  const create = (defaults, validate, arrayItems = {}) => createStore({ namespace: 'x', version: 1,
    kind: 'tool', storage: memory(), defaults, validate, arrayItems });
  assert.throws(() => create({ flag: false }, (p, v) => p !== 'flag' || v === true), /flag/);
  assert.throws(() => create({ title: '' }, (p, v) => p !== 'title' || v.length > 0), /title/);
  assert.throws(() => create({ nothing: null }, (p, v) => p !== 'nothing' || v !== null), /nothing/);
  assert.throws(() => create({ rows: [] }, (p, v) => p !== 'rows.0.deep.n' || v >= 1,
    { rows: { deep: { n: 0 } } }), /rows\.0\.deep\.n/);
  const store = create({ rows: [{ n: 0 }], healthy: 8 }, (p, v) => p !== 'rows.1.n' || v > 0);
  assert.throws(() => store.set({ rows: [{ n: 2 }, { n: 'bad' }] }), /rows\.1\.n/);
  assert.equal(store.get('healthy'), 8);
  const cyclic = { value: 1 }; cyclic.self = cyclic;
  assert.throws(() => create({ cyclic }, () => true), /cyclic/);
  assert.throws(() => create({ value: 1 }, (p) => { if (p === 'value') throw new Error('validator'); return true; }), /value/);
});

test('AUD-20 replays multiple nested and array edits over recovered saved data', () => {
  const saved = { title: 'saved', nested: { left: 7, right: 8 }, items: [{ value: 2 }, { value: 3 }], enabled: true };
  const disk = failingReads({ 'x:tool:v1': JSON.stringify(saved) });
  const defaults = { title: 'default', nested: { left: 0, right: 0 }, items: [{ value: 0 }], enabled: true };
  const store = createStore({ namespace: 'x', version: 1, kind: 'tool', storage: disk.storage, defaults });
  assert.equal(store.readStatus, 'unavailable');
  assert.equal(store.update('nested.left', 10), false);
  assert.equal(store.update('items.1.value', 5), false);
  assert.equal(store.set({ enabled: false }), false);
  assert.equal(disk.writes, 1); // only the harmless capability probe ran
  assert.equal(disk.saved.getItem(store.key), JSON.stringify(saved));
  disk.setReadable(true);
  assert.equal(store.reload(), true);
  assert.deepEqual(store.state, { title: 'saved', nested: { left: 10, right: 8 }, items: [{ value: 2 }, { value: 5 }], enabled: false });
  assert.deepEqual(JSON.parse(disk.saved.getItem(store.key)), store.state);
  const reloaded = createStore({ namespace: 'x', version: 1, kind: 'tool', storage: disk.storage, defaults });
  assert.deepEqual(reloaded.state, store.state);
});

test('AUD-20 simultaneous read/write outage protects both namespaces and explicit clearing', () => {
  const disk = failingReads({ 'x:mainui:v1': JSON.stringify({ theme: 'dark', sound: { volume: 25 }, keybinds: { enabled: true, bindings: { first: 'KeyJ', second: 'KeyK' } } }),
    'x:tool:v1': JSON.stringify({ title: 'saved', queue: [{ n: 2 }] }) });
  disk.setWritable(false);
  const shared = createStore({ namespace: 'x', version: 1, storage: disk.storage });
  const tool = createStore({ namespace: 'x', version: 1, kind: 'tool', storage: disk.storage,
    defaults: { title: 'default', queue: [{ n: 0 }] } });
  assert.equal(shared.update('keybinds.bindings.first', null), false);
  assert.equal(tool.update('queue.0.n', 9), false);
  assert.equal(shared.hasPendingChanges, true);
  disk.setReadable(true);
  assert.equal(shared.reload(), false); assert.equal(tool.reload(), false);
  assert.equal(shared.get('keybinds.bindings.first'), null);
  assert.equal(shared.get('keybinds.bindings.second'), 'KeyK');
  assert.equal(tool.get('title'), 'saved');
  assert.equal(JSON.parse(disk.saved.getItem(shared.key)).keybinds.bindings.first, 'KeyJ');
  disk.setWritable(true);
  assert.equal(shared.update('sound.volume', 30), true);
  assert.equal(tool.update('queue.0.n', 10), true);
  assert.equal(shared.hasPendingChanges, false);
  assert.equal(JSON.parse(disk.saved.getItem(shared.key)).keybinds.bindings.first, null);
  assert.equal(JSON.parse(disk.saved.getItem(tool.key)).title, 'saved');
});

test('AUD-20 missing data and corrupt JSON are distinct from read outage', () => {
  const empty = createStore({ namespace: 'x', version: 1, kind: 'tool', storage: memory(), defaults: { n: 1 } });
  assert.equal(empty.readStatus, 'missing');
  assert.equal(empty.set({ n: 2 }), true);
  const damaged = createStore({ namespace: 'x', version: 1, kind: 'tool',
    storage: memory({ 'x:tool:v1': '{bad' }), defaults: { n: 1 } });
  assert.equal(damaged.readStatus, 'corrupt');
  assert.equal(damaged.get('n'), 1);
  const disk = failingReads({ 'x:tool:v1': '{bad' });
  const waiting = createStore({ namespace: 'x', version: 1, kind: 'tool', storage: disk.storage, defaults: { n: 1 } });
  assert.equal(waiting.readStatus, 'unavailable');
  disk.setReadable(true); waiting.reload(); assert.equal(waiting.readStatus, 'corrupt');
});

test('AUD-21 public action references stay frozen and handler still executes', () => {
  const original = [{ id: 'go', defaultKeys: ['KeyG'], handler: () => { calls++; } }];
  let calls = 0;
  const storage = memory();
  const manager = createKeybindManager({ actions: original, store: createStore({ namespace: 'x', version: 1, storage }) });
  assert.throws(() => { manager.actions.pop(); }, TypeError);
  assert.throws(() => { manager.actions[0].defaultKeys.push('KeyH'); }, TypeError);
  original.push({ id: 'added', defaultKeys: ['KeyA'] });
  original[0].handler = () => { calls += 10; };
  assert.equal(manager.actions.length, 1);
  const ev = { code: 'KeyG', key: 'g', target: null, repeat: false, isComposing: false,
    ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, defaultPrevented: false };
  const matched = manager.matchEvent(ev);
  assert.equal(matched, manager.actions[0]);
  assert.throws(() => { matched.id = 'changed'; }, TypeError);
  matched.handler(); assert.equal(calls, 1);
  assert.equal(manager.assign('go', 'KeyH').status, 'ok');
  assert.equal(manager.getBinding('go'), 'KeyH');
  manager.clear('go'); assert.equal(manager.getBinding('go'), null);
  manager.restoreDefaults(); assert.equal(manager.getBinding('go'), 'KeyG');
  assert.equal(JSON.parse(storage.getItem('x:mainui:v1')).keybinds.bindings.go, 'KeyG');
});

test('AUD-22 initial Tab and Shift+Tab, wrapping and no controls stay in panel', () => {
  const win = dom();
  const panel = win.document.createElement('div'); panel.tabIndex = -1;
  panel.innerHTML = '<button id="first">first</button><button id="last">last</button>';
  win.document.body.append(panel);
  const tab = (shiftKey = false) => new win.KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });
  panel.focus(); assert.equal(handleFocusTrap(tab(), panel), true);
  assert.equal(win.document.activeElement.id, 'first');
  win.document.getElementById('last').focus(); assert.equal(handleFocusTrap(tab(), panel), true);
  assert.equal(win.document.activeElement.id, 'first');
  assert.equal(handleFocusTrap(tab(true), panel), true);
  assert.equal(win.document.activeElement.id, 'last');
  panel.innerHTML = '<button hidden>hidden</button><button disabled>disabled</button><div inert><button>inert</button></div><div style="display:none"><button>css hidden</button></div><button tabindex="-1">skip</button>';
  panel.focus(); const ev = tab(); assert.equal(handleFocusTrap(ev, panel), true);
  assert.equal(ev.defaultPrevented, true); assert.equal(win.document.activeElement, panel);
});

test('AUD-22 both drawers trap panel focus, restore opener and survive redraw/remount', () => {
  const win = dom();
  const ui = createMainUI({ tool: { id: 'chime', name: 'Chime', logoText: '♪' },
    storage: { namespace: 'chime', version: 2 } }).mount(win.document.getElementById('app'));
  for (const side of ['left', 'right']) {
    const opener = win.document.querySelector(side === 'left' ? '[data-mui-focus="menu"]' : '[data-mui-focus="general"]');
    opener.focus(); opener.click();
    const overlay = win.document.querySelector(`.mui-overlay--${side}`);
    const panel = overlay.querySelector('.mui-drawer');
    assert.equal(win.document.activeElement, panel);
    assert.equal(win.document.querySelector('.mui-shell').hasAttribute('inert'), true);
    panel.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
    assert.equal(win.document.activeElement, focusableWithin(panel).at(-1));
    ui.setLanguage('es'); ui.setTheme('dark');
    assert.equal(overlay.classList.contains('is-open'), true);
    overlay.querySelector('.mui-drawer__close').click();
    assert.equal(win.document.querySelector('.mui-shell').hasAttribute('inert'), false);
    assert.equal(win.document.activeElement.dataset.muiFocus, side === 'left' ? 'menu' : 'general');
  }
  ui.destroy(); assert.equal(win.document.querySelector('.mui-root'), null);
  ui.mount(win.document.getElementById('app'));
  win.document.querySelector('[data-mui-focus="menu"]').click();
  assert.equal(ui.drawers.left.isOpen, true);
  ui.destroy(); assert.equal(win.document.querySelector('.mui-root'), null);
});

test('AUD-20 keybind change during outage preserves untouched saved bindings', () => {
  const disk = failingReads({ 'x:mainui:v1': JSON.stringify({ keybinds: { enabled: false,
    bindings: { first: 'KeyJ', second: 'KeyM' } } }) });
  const store = createStore({ namespace: 'x', version: 1, storage: disk.storage });
  const keys = createKeybindManager({ store, actions: [
    { id: 'first', defaultKeys: ['KeyB'] }, { id: 'second', defaultKeys: ['KeyH'] },
  ] });
  assert.equal(keys.assign('first', 'KeyL').status, 'ok');
  disk.setReadable(true); store.reload();
  assert.equal(keys.getBinding('first'), 'KeyL');
  assert.equal(keys.getBinding('second'), 'KeyM');
  assert.equal(store.get('keybinds.enabled'), false);
});

test('AUD-19 valid indexed entries survive while invalid indexed fallback is rejected', () => {
  const defaults = { rows: [{ n: 0 }], sibling: 'kept' };
  const validate = (path, value) => path !== 'rows.1.n' || value >= 1;
  const storage = memory();
  const make = () => createStore({ namespace: 'indexed', version: 1, kind: 'tool', storage, defaults, validate });
  const fromUpdate = createStore({ namespace: 'indexed', version: 1, kind: 'tool', storage: memory(), defaults, validate });
  assert.equal(fromUpdate.update('rows.1.n', 3), true);
  assert.deepEqual(fromUpdate.get('rows'), [{ n: 0 }, { n: 3 }]);
  const store = make();
  assert.equal(store.set({ rows: [{ n: 0 }, { n: 3 }] }), true);
  assert.equal(store.get('rows.1.n'), 3);
  assert.equal(store.update('rows.1.n', 4), true);
  assert.equal(make().get('rows.1.n'), 4);
  assert.throws(() => store.update('rows.1.n', 'bad'), /rows\.1\.n/);
  assert.equal(store.get('rows.1.n'), 4);
  assert.equal(store.get('sibling'), 'kept');
  store.reload(); assert.equal(store.get('rows.1.n'), 4);
});

test('AUD-19 array repair rechecks shifted indices and keeps healthy entries', () => {
  const validate = (path, value) => path !== 'rows' || value.every((entry, index) =>
    typeof entry.n !== 'number' || entry.n >= index);
  const store = createStore({ namespace: 'shift', version: 1, kind: 'tool', storage: memory(),
    defaults: { rows: [{ n: 0 }], sibling: 'kept' }, validate });
  store.set({ rows: [{ n: 0 }, { n: 1 }, { n: 'bad' }, { n: 3 }] });
  assert.deepEqual(store.get('rows'), [{ n: 0 }, { n: 1 }, { n: 3 }]);
  assert.equal(store.get('sibling'), 'kept');
});

test('AUD-20 an explicit default during outage overrides only that saved field', () => {
  const disk = failingReads({ 'x:tool:v1': JSON.stringify({ n: 9, label: 'saved', nested: { keep: 7 } }) });
  const store = createStore({ namespace: 'x', version: 1, kind: 'tool', storage: disk.storage,
    defaults: { n: 1, label: 'default', nested: { keep: 0 } } });
  assert.equal(store.set({ label: 'default' }), false);
  disk.setReadable(true); store.reload();
  assert.deepEqual(store.state, { n: 9, label: 'default', nested: { keep: 7 } });
  assert.deepEqual(JSON.parse(disk.saved.getItem(store.key)), store.state);
});

test('AUD-20 read outage after a successful startup retains state and merges later edits', () => {
  const saved = memory({ 'x:tool:v1': JSON.stringify({ n: 9, label: 'saved' }) });
  let readable = true;
  const storage = createSafeStorage({ localStorage: {
    getItem(key) { if (!readable) throw new Error('read'); return saved.getItem(key); },
    setItem: saved.setItem, removeItem: saved.removeItem,
  } });
  const store = createStore({ namespace: 'x', version: 1, kind: 'tool', storage,
    defaults: { n: 1, label: 'default' } });
  assert.equal(store.get('label'), 'saved');
  readable = false; assert.equal(store.reload(), false);
  assert.equal(store.get('label'), 'saved');
  assert.equal(store.set({ n: 10 }), false);
  assert.equal(JSON.parse(saved.getItem(store.key)).n, 9);
  readable = true; assert.equal(store.reload(), true);
  assert.deepEqual(store.state, { n: 10, label: 'saved' });
});
