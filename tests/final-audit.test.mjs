import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createStore } from '../MAIN_UI/core/store.js';
import { createMainUI } from '../MAIN_UI/index.js';

function memory(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); return true; },
  };
}

const defaults = {
  settings: { mode: 'safe', enabled: true },
  nested: { options: { mode: 'safe', enabled: true }, preserved: 5 },
  entries: [{ options: { mode: 'safe', enabled: true } }],
  sibling: 'default',
};
const validate = (path, value) => {
  if (['settings', 'nested.options', 'entries.0.options'].includes(path)) {
    return value.mode !== 'invalid';
  }
  return true;
};
const invalid = {
  settings: { mode: 'invalid', enabled: false },
  nested: { options: { mode: 'invalid', enabled: false }, preserved: 9 },
  entries: [{ options: { mode: 'invalid', enabled: false } }],
};
const expected = {
  settings: { mode: 'safe', enabled: true },
  nested: { options: { mode: 'safe', enabled: true }, preserved: 9 },
  entries: [{ options: { mode: 'safe', enabled: true } }],
  sibling: 'kept',
};
function makeStore(storage = memory()) {
  return createStore({ namespace: 'audit', version: 7, kind: 'tool', storage, defaults, validate });
}

test('AUD-08 set, update, initial read, reload validate objects identically', () => {
  const setStore = makeStore();
  setStore.set({ sibling: 'kept' });
  setStore.set(invalid);
  const setResult = structuredClone(setStore.state);

  const updateStore = makeStore();
  updateStore.set({ sibling: 'kept' });
  updateStore.update('settings', invalid.settings);
  updateStore.update('nested', invalid.nested);
  updateStore.update('entries', invalid.entries);
  const updateResult = structuredClone(updateStore.state);

  const saved = memory({ 'audit:tool:v7': JSON.stringify({ ...invalid, sibling: 'kept' }) });
  const readStore = makeStore(saved);
  const readResult = structuredClone(readStore.state);
  readStore.set({ settings: { mode: 'safe', enabled: false } });
  saved.setItem('audit:tool:v7', JSON.stringify({ ...invalid, sibling: 'kept' }));
  readStore.reload();
  const reloadResult = structuredClone(readStore.state);

  assert.deepEqual(setResult, expected);
  assert.deepEqual(updateResult, expected);
  assert.deepEqual(readResult, expected);
  assert.deepEqual(reloadResult, expected);
});

function uiEnv() {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', {
    url: 'http://localhost/', pretendToBeVisual: true,
  });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  const ui = createMainUI({
    tool: { id: 'chime', name: 'Chime', logoText: '♪', accentColor: '#DB2777' },
    storage: { namespace: 'chime', version: 2 },
    actions: [
      { id: 'first', labelKey: 'tool.first', defaultKeys: ['KeyB'] },
      { id: 'second', labelKey: 'tool.second', defaultKeys: ['KeyH'] },
    ],
    strings: { en: { 'tool.first': 'First', 'tool.second': 'Second' } },
  }).mount(document.getElementById('app'));
  document.querySelector('.mui-header__menu').click();
  document.querySelectorAll('.mui-overlay--left .mui-menu-item')[3].click();
  document.querySelectorAll('.mui-overlay--left .mui-menu-item')[0].click();
  return { dom, ui, doc: document, win: dom.window };
}
function press(win, code, keyName = code) {
  win.document.body.dispatchEvent(new win.KeyboardEvent('keydown', {
    code, key: keyName, bubbles: true, cancelable: true,
  }));
}

test('AUD-09 keybind internal rebuild keeps stable focus ID for language refresh', () => {
  const { ui, doc, win } = uiEnv();
  const first = doc.querySelector('[data-action="first"] .mui-keybind-register');
  const initialId = first.dataset.muiFocusId;
  assert.ok(initialId);
  first.click();
  press(win, 'KeyJ', 'j');
  const rebuilt = doc.querySelector('[data-action="first"] .mui-keybind-register');
  assert.equal(rebuilt.dataset.muiFocusId, initialId);
  assert.equal(doc.activeElement, rebuilt);
  ui.setLanguage('ja');
  assert.equal(doc.activeElement.dataset.muiFocusId, initialId);
  ui.destroy();
});

test('AUD-09 register, duplicate, cancel, clear and restore keep focus in all languages', () => {
  for (const lang of ['ja', 'en', 'ko', 'zh', 'es']) {
    const { ui, doc, win } = uiEnv();
    ui.setLanguage(lang);
    const left = doc.querySelector('.mui-overlay--left');
    const body = left.querySelector('.mui-drawer__body');
    const control = (action, type) => body.querySelector(`[data-action="${action}"] .mui-keybind-${type}`);
    const assertFocus = (id) => {
      assert.equal(doc.activeElement?.dataset.muiFocusId, id, lang);
      ui.setLanguage(lang);
      ui.setTheme(ui.theme === 'dark' ? 'light' : 'dark');
      assert.equal(doc.activeElement?.dataset.muiFocusId, id, `${lang}: after redraw`);
    };
    const ids = [...body.querySelectorAll('[data-mui-focus-id]')].map((node) => node.dataset.muiFocusId);
    assert.equal(new Set(ids).size, ids.length, `${lang}: duplicate focus ID`);

    body.scrollTop = 80;
    const firstRegister = control('first', 'register').dataset.muiFocusId;
    control('first', 'register').click();
    press(win, 'KeyJ', 'j');
    assert.equal(ui.keybinds.getBinding('first'), 'KeyJ');
    assert.equal(body.scrollTop, 80);
    assertFocus(firstRegister);

    const secondRegister = control('second', 'register').dataset.muiFocusId;
    control('second', 'register').click();
    press(win, 'KeyJ', 'j');
    assert.equal(ui.keybinds.getBinding('second'), 'KeyH', `${lang}: duplicate rejected`);
    assertFocus(secondRegister);

    control('second', 'register').click();
    press(win, 'Escape');
    assertFocus(secondRegister);

    control('first', 'clear').click();
    assert.equal(ui.keybinds.getBinding('first'), null);
    assertFocus(firstRegister); // disabled Clear falls back to Register

    const restore = body.querySelector('[data-mui-focus-id="keybinds:restore"]');
    restore.click();
    assert.equal(ui.keybinds.getBinding('first'), 'KeyB');
    assertFocus('keybinds:restore');
    assert.equal(ui.keybinds.capturing, false);
    left.querySelector('.mui-drawer__back').click();
    assert.equal(ui.drawers.left.currentView, 'settings');
    ui.destroy();
  }
});

test('AUD-08 throwing object validator and cyclic input cannot bypass validation', () => {
  const cyclic = { mode: 'invalid', enabled: false };
  cyclic.self = cyclic;
  const store = createStore({ namespace: 'audit', version: 8, kind: 'tool', storage: memory(),
    defaults: { settings: { mode: 'safe', enabled: true }, sibling: 4 },
    validate(path, value) {
      if (path === 'settings' && value.mode === 'invalid') throw new Error('invalid container');
      return true;
    },
  });
  assert.doesNotThrow(() => store.set({ settings: cyclic, sibling: 7 }));
  assert.deepEqual(store.get('settings'), { mode: 'safe', enabled: true });
  assert.equal(store.get('sibling'), 7);
  assert.doesNotThrow(() => store.update('settings', cyclic));
  assert.equal(store.get('sibling'), 7);
});
