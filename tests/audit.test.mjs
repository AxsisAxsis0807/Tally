import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createMainUI } from '../MAIN_UI/index.js';
import { createStore } from '../MAIN_UI/core/store.js';
import { createKeybindManager } from '../MAIN_UI/core/keybind-manager.js';
import { isReservedKeyId } from '../MAIN_UI/core/keys.js';

const config = { tool: { name: 'Chime', logoText: '♪' }, storage: { namespace: 'chime', version: 2 }, actions: [
  { id: 'first', defaultKeys: ['KeyA'] }, { id: 'second', defaultKeys: ['KeyA'] },
] };
function setup(overrides = {}) {
  const dom = new JSDOM('<!doctype html><div id="app"></div>', { url: 'http://localhost', pretendToBeVisual: true });
  globalThis.window = dom.window; globalThis.document = dom.window.document;
  const ui = createMainUI({ ...config, ...overrides });
  ui.mount(document.getElementById('app'));
  return { dom, ui };
}
function storage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k,v) => { map.set(k,v); return true; } };
}

test('language and theme retain the exact tool DOM and initialize slots once', () => {
  let count = 0, cleaned = 0;
  const { ui } = setup({ slots: { tool(el) { count++; el.innerHTML = '<input value="playing">'; return () => cleaned++; } } });
  const node = document.querySelector('.mui-tool-slot input');
  node.value = 'edited';
  ui.setLanguage('ja'); ui.setTheme('dark'); ui.setLanguage('en');
  assert.equal(document.querySelector('.mui-tool-slot input'), node);
  assert.equal(node.value, 'edited'); assert.equal(count, 1); assert.equal(cleaned, 0);
  ui.destroy(); assert.equal(cleaned, 1);
});

test('mount/destroy cycles leave one global key handler and release it', () => {
  let calls = 0;
  const { ui } = setup({ actions: [{ id: 'go', defaultKeys: ['KeyG'], handler() { calls++; } }] });
  const ev = () => window.dispatchEvent(new window.KeyboardEvent('keydown', { code: 'KeyG', key: 'g', bubbles: true }));
  ev(); assert.equal(calls, 1);
  ui.mount(document.getElementById('app')); ev(); assert.equal(calls, 2);
  ui.destroy(); ev(); assert.equal(calls, 2);
  ui.mount(document.getElementById('app')); ev(); assert.equal(calls, 3);
  ui.destroy();
});

test('default, restored and saved duplicate keys yield one owner', () => {
  const memory = storage({ 'x:mainui:v1': JSON.stringify({ keybinds: { bindings: { first: 'KeyA', second: 'KeyA' } } }) });
  const store = createStore({ namespace: 'x', version: 1, storage: memory });
  const keys = createKeybindManager({ actions: config.actions, store });
  assert.equal(keys.getBinding('first'), 'KeyA'); assert.equal(keys.getBinding('second'), null);
  assert.equal(keys.assign('second', 'KeyA').status, 'duplicate');
  keys.restoreDefaults(); assert.equal(keys.getBinding('second'), null);
});

test('tool settings use a separate versioned key and restore safely', () => {
  const memory = storage();
  const { ui } = setup({ toolSettings: { defaults: { pace: 3, options: { visible: true } }, validate: (path, value) => path !== 'pace' || value >= 1 && value <= 5 } });
  // Recreate with a controlled shared storage to inspect the generic contract.
  const tool = createStore({ namespace: 'x', version: 2, kind: 'tool', storage: memory,
    defaults: { pace: 3, options: { visible: true } }, validate: (path, value) => path !== 'pace' || value >= 1 && value <= 5 });
  tool.update('pace', 4); tool.update('options.visible', false);
  assert.equal(memory.map.has('x:mainui:v2'), false);
  const restored = createStore({ namespace: 'x', version: 2, kind: 'tool', storage: memory, defaults: { pace: 3, options: { visible: true } }, validate: (path, value) => path !== 'pace' || value >= 1 && value <= 5 });
  assert.equal(restored.get('pace'), 4); assert.equal(restored.get('options.visible'), false);
  assert.ok(ui.toolStore); assert.equal(ui.toolStore.key, 'chime:tool:v2'); ui.destroy();
});

test('invalid saved fields reset individually and prototype keys are ignored', () => {
  const memory = storage({ 'x:mainui:v1': JSON.stringify({ theme: 'dark', language: 9, broadcast: { panelOpacity: 999, screenBackground: 'green', textColor: 'red' }, keybinds: { bindings: { ok: 'KeyA', bad: 'Ctrl+KeyL', '__proto__': 'KeyB' } }, '__proto__': { evil: true } }) });
  const store = createStore({ namespace: 'x', version: 1, storage: memory });
  assert.equal(store.get('theme'), 'dark'); assert.equal(store.get('language'), null);
  assert.equal(store.get('broadcast.panelOpacity'), 100); assert.equal(store.get('broadcast.screenBackground'), 'green');
  assert.equal(store.get('broadcast.textColor'), '#0F172A');
  assert.equal(store.get('keybinds.bindings.ok'), 'KeyA'); assert.equal(store.get('keybinds.bindings.bad'), undefined);
  assert.equal(store.update('__proto__.evil', true), false);
});

test('reserved keys cannot be assigned or executed', () => {
  const store = createStore({ namespace: 'x', version: 1, storage: storage() });
  const keys = createKeybindManager({ actions: [{ id: 'go', defaultKeys: ['Ctrl+KeyL'] }], store });
  assert.equal(keys.getBinding('go'), null); assert.equal(keys.assign('go', 'Ctrl+KeyL').status, 'reserved');
  assert.equal(isReservedKeyId('Escape'), true); assert.equal(isReservedKeyId('KeyA'), false);
});

test('isolated tool slot keeps its style and DOM inside shadow root', () => {
  const { ui } = setup({ slots: { isolated: true, tool(root) { root.innerHTML = '<style>.mui-header{display:none} button{color:red}</style><button>Tool</button>'; } } });
  const slot = document.querySelector('.mui-tool-slot');
  assert.ok(slot.shadowRoot.querySelector('button'));
  assert.equal(document.querySelector('.mui-tool-slot button'), null);
  assert.ok(document.querySelector('.mui-header'));
  ui.destroy();
});

test('capture is released on close, refresh, destroy and repeated mount', () => {
  const { ui } = setup();
  const captureCount = () => ui.keybinds.capturing;
  document.querySelector('.mui-header__menu').click();
  [...document.querySelectorAll('.mui-overlay--left .mui-menu-item')].find((n) => n.textContent.includes('Settings')).click();
  document.querySelector('.mui-overlay--left .mui-menu-item').click();
  document.querySelector('.mui-keybind-register').click(); assert.equal(captureCount(), true);
  ui.setLanguage('ja'); assert.equal(captureCount(), false);
  document.querySelector('.mui-keybind-register').click(); assert.equal(captureCount(), true);
  document.querySelector('.mui-overlay--left .mui-drawer__close').click(); assert.equal(captureCount(), false);
  ui.destroy(); assert.equal(captureCount(), false);
});

test('focus follows rebuilt header and drawer; close returns to current opener', () => {
  const { ui } = setup();
  const theme = document.querySelector('[data-mui-focus="theme"]');
  theme.focus(); ui.setTheme('dark');
  assert.equal(document.activeElement.dataset.muiFocus, 'theme');
  const menu = document.querySelector('[data-mui-focus="menu"]');
  menu.click(); ui.setLanguage('ja');
  document.querySelector('.mui-overlay--left .mui-drawer__close').click();
  assert.equal(document.activeElement, document.querySelector('[data-mui-focus="menu"]'));
  assert.notEqual(document.activeElement, menu);
  ui.destroy();
});

test('tool store rejects malformed data while retaining healthy tool fields', () => {
  const memory = storage({ 'x:tool:v1': JSON.stringify({ pace: 999, options: { visible: false }, extra: 'unsafe' }) });
  const tool = createStore({ namespace: 'x', version: 1, kind: 'tool', storage: memory,
    defaults: { pace: 3, options: { visible: true } }, validate: (path, value) => path !== 'pace' || Number.isInteger(value) && value >= 1 && value <= 5 });
  assert.equal(tool.get('pace'), 3); assert.equal(tool.get('options.visible'), false);
  assert.equal(tool.get('extra'), undefined);
});
