import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createSafeStorage } from '../MAIN_UI/core/storage.js';
import { createStore } from '../MAIN_UI/core/store.js';
import { createKeybindManager } from '../MAIN_UI/core/keybind-manager.js';
import { createI18n } from '../MAIN_UI/core/i18n.js';
import { createMainUI } from '../MAIN_UI/index.js';
import { createHeader } from '../MAIN_UI/components/header.js';
import { dictionaries } from '../MAIN_UI/i18n/index.js';
import { readFileSync } from 'node:fs';

function memory(initial = {}) {
  const values = new Map(Object.entries(initial));
  return { values, getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); return true; },
    removeItem: (key) => values.delete(key) };
}
function env(config = {}, url = 'http://localhost/') {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { url, pretendToBeVisual: true });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  const ui = createMainUI({ tool: { id: 'chime', name: 'Chime', logoText: '♪', accentColor: '#DB2777' },
    storage: { namespace: 'chime', version: 2 }, ...config }).mount(document.getElementById('app'));
  return { ui, dom, doc: document, win: dom.window };
}
function press(win, code, keyName = code) {
  win.document.body.dispatchEvent(new win.KeyboardEvent('keydown', { code, key: keyName, bubbles: true, cancelable: true }));
}

test('AUD-10 read-only persisted shared and tool data survive startup and failed writes', () => {
  const saved = memory({ 'x:mainui:v1': JSON.stringify({ theme: 'dark', sound: { volume: 25 } }),
    'x:tool:v1': JSON.stringify({ pace: 4 }) });
  let writes = 0;
  const backing = { getItem: saved.getItem, setItem() { writes++; throw new Error('quota'); }, removeItem: saved.removeItem };
  const safe = createSafeStorage({ localStorage: backing });
  assert.equal(safe.getItem('x:mainui:v1'), saved.getItem('x:mainui:v1'));
  assert.equal(safe.getItem('x:tool:v1'), saved.getItem('x:tool:v1'));
  const shared = createStore({ namespace: 'x', version: 1, storage: safe });
  const tool = createStore({ namespace: 'x', version: 1, kind: 'tool', storage: safe, defaults: { pace: 3 } });
  assert.equal(shared.get('theme'), 'dark'); assert.equal(shared.get('sound.volume'), 25);
  assert.equal(tool.get('pace'), 4);
  assert.equal(shared.set({ theme: 'light' }), false);
  shared.reload(); assert.equal(shared.get('theme'), 'light');
  assert.equal(tool.get('pace'), 4);
  assert.ok(writes > 0);
});

test('AUD-11 normalized cross-field objects and arrays validate consistently', () => {
  const defaults = { range: { min: 0, max: 5 }, group: { range: { min: 0, max: 5 }, keep: 2 },
    rows: [{ min: 0, max: 5 }], sibling: 'default' };
  const validate = (path, value) => !['range', 'group.range', 'rows.0'].includes(path) || value.min <= value.max;
  const candidate = { range: { min: 10, max: '20' }, group: { range: { min: 10, max: '20' }, keep: 7 }, rows: [{ min: 10, max: '20' }], sibling: 'kept' };
  const expected = { range: { min: 0, max: 5 }, group: { range: { min: 0, max: 5 }, keep: 7 }, rows: [{ min: 0, max: 5 }], sibling: 'kept' };
  const make = (storage = memory()) => createStore({ namespace: 'x', version: 1, kind: 'tool', storage, defaults, validate });
  const a = make(); a.set(candidate); assert.deepEqual(a.state, expected);
  const b = make(); for (const [key, value] of Object.entries(candidate)) b.update(key, value);
  assert.deepEqual(b.state, expected);
  const saved = memory({ 'x:tool:v1': JSON.stringify(candidate) });
  const c = make(saved); assert.deepEqual(c.state, expected);
  c.reload(); assert.deepEqual(c.state, expected);
  const d = make(); d.set(candidate); const persisted = make(memory({ 'x:tool:v1': JSON.stringify(d.state) }));
  assert.deepEqual(persisted.state, d.state);
});

test('AUD-12 public state, get, callbacks and input cannot mutate internal state', () => {
  const storage = memory();
  const store = createStore({ namespace: 'x', version: 1, kind: 'tool', storage,
    defaults: { nested: { n: 1 }, rows: [{ n: 2 }] } });
  const input = { nested: { n: 4 }, rows: [{ n: 5 }] };
  let second = 0;
  store.subscribe((value) => { value.nested.n = 99; });
  store.subscribe(() => { second++; });
  store.set(input); input.nested.n = 20; input.rows[0].n = 30;
  assert.throws(() => { store.state.nested.n = 10; }, TypeError);
  assert.throws(() => { store.get('rows')[0].n = 11; }, TypeError);
  assert.deepEqual(store.state, { nested: { n: 4 }, rows: [{ n: 5 }] });
  assert.equal(second, 1);
  assert.deepEqual(JSON.parse(storage.getItem(store.key)), store.state);
});

test('AUD-13 duplicate and unsafe action IDs are rejected at registration', () => {
  const store = createStore({ namespace: 'x', version: 1, storage: memory() });
  for (const id of ['', '__proto__', 42, 'bad.key']) {
    assert.throws(() => createKeybindManager({ store, actions: [{ id }] }), /action id/i);
  }
  assert.throws(() => createKeybindManager({ store, actions: [
    { id: 'same', defaultKeys: ['KeyJ'] }, { id: 'same', defaultKeys: ['KeyK'] },
  ] }), /duplicate action id/i);
});

test('AUD-14 English-only tool names resolve in all five languages', () => {
  const i18n = createI18n({ lang: 'ja', dicts: dictionaries, strings: { en: { 'tool.action': 'Ring {count}', 'tool.section': 'Layout' } } });
  for (const lang of ['ja', 'en', 'ko', 'zh', 'es']) {
    i18n.setLang(lang);
    assert.equal(i18n.has('tool.action'), true);
    assert.equal(i18n.t('tool.action', { count: 2 }), 'Ring 2');
    assert.equal(i18n.t('tool.section'), 'Layout');
    assert.equal(i18n.has('tool.missing'), false);
  }
});

test('AUD-15 switching capture rows restores the old row and leaves one listener', () => {
  for (const lang of ['ja', 'en', 'ko', 'zh', 'es']) {
    const { ui, doc, win } = env({ actions: [
      { id: 'first', defaultKeys: ['KeyB'] }, { id: 'second', defaultKeys: ['KeyH'] },
    ] });
    ui.setLanguage(lang);
    doc.querySelector('.mui-header__menu').click();
    doc.querySelectorAll('.mui-overlay--left .mui-menu-item')[3].click();
    doc.querySelectorAll('.mui-overlay--left .mui-menu-item')[0].click();
    const control = (id) => doc.querySelector(`[data-action="${id}"] .mui-keybind-register`);
    control('first').click(); control('second').click();
    assert.equal(doc.querySelector('[data-action="first"]').classList.contains('is-capturing'), false);
    assert.equal(control('first').disabled, false);
    assert.equal(doc.querySelector('[data-action="first"] .mui-note--capture'), null);
    press(win, 'KeyJ', 'j');
    assert.equal(ui.keybinds.getBinding('first'), 'KeyB');
    assert.equal(ui.keybinds.getBinding('second'), 'KeyJ');
    ui.destroy();
  }
});

test('AUD-16 repeated language menu open releases every pointer listener', () => {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
  globalThis.window = dom.window; globalThis.document = dom.window.document;
  const doc = dom.window.document;
  let adds = 0, removes = 0;
  const add = doc.addEventListener.bind(doc), remove = doc.removeEventListener.bind(doc);
  doc.addEventListener = (type, ...args) => { if (type === 'pointerdown') adds++; return add(type, ...args); };
  doc.removeEventListener = (type, ...args) => { if (type === 'pointerdown') removes++; return remove(type, ...args); };
  const header = createHeader({ t: (key) => key, tool: { name: 'Chime' }, theme: 'light', language: 'en',
    onOpenMenu() {}, onOpenGeneral() {}, onToggleTheme() {}, onLanguageChange() {}, onUnavailable() {} });
  doc.body.append(header.element);
  const button = doc.querySelector('.mui-lang-btn');
  for (let i = 0; i < 3; i++) button.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  assert.equal(adds, 1);
  header.destroy(); assert.equal(removes, adds);
});

test('AUD-17 CSS uses the actual WebKit and Firefox range track selectors', () => {
  const css = readFileSync(new URL('../MAIN_UI/styles/settings.css', import.meta.url), 'utf8');
  assert.match(css, /\.mui-slider::\-webkit-slider-runnable-track\s*\{/);
  assert.match(css, /\.mui-slider::\-moz-range-track\s*\{/);
});

test('AUD-18 OBS never initializes ordinary footer but normal view does', () => {
  let toolRuns = 0, footerRuns = 0, toolStops = 0, footerStops = 0;
  const slots = { isolated: true, tool(root) { toolRuns++; root.innerHTML = '<span>tool</span>'; return () => toolStops++; },
    footer(node) { footerRuns++; node.textContent = 'test footer'; return () => footerStops++; } };
  const obs = env({ slots }, 'http://localhost/?obs=true');
  assert.equal(toolRuns, 1); assert.equal(footerRuns, 0);
  assert.equal(obs.doc.querySelector('[data-role="footer-slot"]'), null);
  obs.ui.destroy(); assert.equal(toolStops, 1); assert.equal(footerStops, 0);
  const normal = env({ slots });
  assert.equal(footerRuns, 1); assert.equal(normal.doc.querySelector('[data-role="footer-slot"]').textContent, 'test footer');
  normal.ui.destroy(); assert.equal(footerStops, 1);
});

test('AUD-10 write failure after startup keeps latest data until recovery', () => {
  const saved = memory({ 'x:mainui:v1': JSON.stringify({ theme: 'dark' }), 'x:tool:v1': JSON.stringify({ pace: 4 }) });
  let blocked = false;
  const backing = { getItem: saved.getItem, removeItem: saved.removeItem,
    setItem(key, value) { if (blocked) throw new Error('quota'); saved.setItem(key, value); } };
  const safe = createSafeStorage({ localStorage: backing });
  const shared = createStore({ namespace: 'x', version: 1, storage: safe });
  const tool = createStore({ namespace: 'x', version: 1, kind: 'tool', storage: safe, defaults: { pace: 3 } });
  assert.equal(shared.get('theme'), 'dark'); assert.equal(tool.get('pace'), 4);
  blocked = true;
  assert.equal(shared.set({ theme: 'light' }), false);
  assert.equal(tool.set({ pace: 5 }), false);
  assert.equal(safe.available, false); assert.equal(safe.readable, true); assert.equal(safe.writable, false);
  shared.reload(); tool.reload();
  assert.equal(shared.get('theme'), 'light'); assert.equal(tool.get('pace'), 5);
  assert.equal(JSON.parse(saved.getItem(shared.key)).theme, 'dark');
  blocked = false;
  assert.equal(shared.set({ sound: { volume: 25 } }), true);
  assert.equal(tool.set({ pace: 6 }), true);
  assert.equal(safe.available, true);
  shared.reload(); tool.reload();
  assert.equal(shared.get('theme'), 'light'); assert.equal(shared.get('sound.volume'), 25);
  assert.equal(tool.get('pace'), 6);
  assert.equal(JSON.parse(saved.getItem(shared.key)).theme, 'light');
});

test('AUD-10 read failure does not throw, and later reads may recover', () => {
  const saved = memory({ 'x:mainui:v1': JSON.stringify({ theme: 'dark' }) });
  let blocked = true;
  const backing = { getItem(key) { if (blocked) throw new Error('read'); return saved.getItem(key); },
    setItem: saved.setItem, removeItem: saved.removeItem };
  const safe = createSafeStorage({ localStorage: backing });
  assert.equal(safe.readable, false);
  assert.equal(safe.getItem('x:mainui:v1'), null);
  blocked = false;
  assert.equal(safe.getItem('x:mainui:v1'), saved.getItem('x:mainui:v1'));
  assert.equal(safe.readable, true);
});

test('AUD-11 root validation and invalid defaults are explicit', () => {
  const defaults = { min: 0, max: 5, label: 'keep' };
  const validate = (path, value) => path !== '' || value.min <= value.max;
  const store = createStore({ namespace: 'x', version: 1, kind: 'tool', storage: memory(), defaults, validate });
  store.set({ min: 10, max: '20', label: 'saved' });
  assert.deepEqual(store.state, { min: 0, max: 5, label: 'saved' });
  assert.throws(() => createStore({ namespace: 'x', version: 2, kind: 'tool', storage: memory(),
    defaults: { min: 10, max: 5 }, validate }), /invalid default/);
});

test('AUD-12 subscriber exception cannot stop the following subscriber or persistence', () => {
  const storage = memory();
  const store = createStore({ namespace: 'x', version: 1, kind: 'tool', storage, defaults: { n: 1 } });
  let calls = 0;
  store.subscribe(() => { throw new Error('subscriber'); });
  store.subscribe(() => { calls++; });
  store.set({ n: 2 });
  assert.equal(calls, 1);
  assert.equal(JSON.parse(storage.getItem(store.key)).n, 2);
});

test('AUD-13 valid action IDs still assign, clear, restore and save', () => {
  const storage = memory();
  const store = createStore({ namespace: 'x', version: 1, storage });
  const keys = createKeybindManager({ store, actions: [{ id: 'first', defaultKeys: ['KeyJ'] }, { id: 'second', defaultKeys: ['KeyK'] }] });
  assert.equal(keys.assign('first', 'KeyL').status, 'ok');
  assert.equal(keys.assign('second', 'KeyL').status, 'duplicate');
  keys.clear('first'); assert.equal(keys.getBinding('first'), null);
  keys.restoreDefaults(); assert.equal(keys.getBinding('first'), 'KeyJ');
  assert.equal(JSON.parse(storage.getItem(store.key)).keybinds.bindings.first, 'KeyJ');
});

test('AUD-14 action and section labels use English fallback after live redraws', () => {
  const { ui, doc } = env({ actions: [{ id: 'ring', labelKey: 'tool.ring', defaultKeys: ['KeyR'] }],
    strings: { en: { 'tool.ring': 'Ring', 'tool.layout': 'Layout' } },
    generalSettings: [{ id: 'layout', titleKey: 'tool.layout', render() {} }] });
  for (const lang of ['ja', 'en', 'ko', 'zh', 'es']) {
    ui.setLanguage(lang); ui.setTheme('dark');
    doc.querySelector('.mui-header__menu').click();
    doc.querySelectorAll('.mui-overlay--left .mui-menu-item')[3].click();
    doc.querySelectorAll('.mui-overlay--left .mui-menu-item')[0].click();
    assert.match(doc.querySelector('[data-action="ring"]').textContent, /Ring/);
    doc.querySelector('.mui-overlay--left .mui-drawer__close').click();
    doc.querySelector('[data-mui-focus="general"]').click();
    assert.match(doc.querySelector('.mui-overlay--right .mui-menu-item').textContent, /Layout/);
    doc.querySelector('.mui-overlay--right .mui-drawer__close').click();
  }
  ui.destroy();
});

test('AUD-15 capture switching, redraw, exit and remount balance capture listeners', () => {
  const { ui, doc, win } = env({ actions: [
    { id: 'first', defaultKeys: ['KeyB'] }, { id: 'second', defaultKeys: ['KeyH'] },
  ] });
  let adds = 0, removes = 0;
  const add = win.addEventListener.bind(win), remove = win.removeEventListener.bind(win);
  win.addEventListener = (type, listener, capture) => {
    if (type === 'keydown' && capture === true) adds++;
    return add(type, listener, capture);
  };
  win.removeEventListener = (type, listener, capture) => {
    if (type === 'keydown' && capture === true) removes++;
    return remove(type, listener, capture);
  };
  const open = () => {
    doc.querySelector('.mui-header__menu').click();
    doc.querySelectorAll('.mui-overlay--left .mui-menu-item')[3].click();
    doc.querySelectorAll('.mui-overlay--left .mui-menu-item')[0].click();
  };
  const control = (id) => doc.querySelector(`[data-action="${id}"] .mui-keybind-register`);
  open();
  for (let i = 0; i < 4; i++) {
    control('first').click(); control('second').click();
    assert.equal(adds - removes, 1);
    assert.equal(doc.querySelectorAll('.is-capturing').length, 1);
  }
  ui.setLanguage('es'); assert.equal(adds, removes);
  control('first').click(); ui.setTheme('dark'); assert.equal(adds, removes);
  control('first').click(); doc.querySelector('.mui-overlay--left .mui-drawer__close').click();
  assert.equal(adds, removes);
  ui.destroy(); ui.mount(doc.getElementById('app'));
  open(); control('second').click(); press(win, 'Escape');
  assert.equal(adds, removes); ui.destroy(); assert.equal(adds, removes);
});

test('AUD-16 pointer and keyboard opens, outside close and destroy balance listeners', () => {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' });
  globalThis.window = dom.window; globalThis.document = dom.window.document;
  const doc = dom.window.document;
  let adds = 0, removes = 0;
  const add = doc.addEventListener.bind(doc), remove = doc.removeEventListener.bind(doc);
  doc.addEventListener = (type, ...args) => { if (type === 'pointerdown') adds++; return add(type, ...args); };
  doc.removeEventListener = (type, ...args) => { if (type === 'pointerdown') removes++; return remove(type, ...args); };
  const header = createHeader({ t: (key) => key, tool: { name: 'Chime' }, theme: 'light', language: 'en',
    onOpenMenu() {}, onOpenGeneral() {}, onToggleTheme() {}, onLanguageChange() {}, onUnavailable() {} });
  doc.body.append(header.element);
  const button = doc.querySelector('.mui-lang-btn');
  for (let i = 0; i < 3; i++) {
    button.click(); assert.equal(adds - removes, 1);
    button.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    assert.equal(adds - removes, 1);
    doc.body.dispatchEvent(new dom.window.Event('pointerdown', { bubbles: true }));
    assert.equal(adds, removes);
  }
  button.click(); header.destroy(); assert.equal(adds, removes);
});
