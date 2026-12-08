import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createMainUI } from '../MAIN_UI/index.js';
import { createStore } from '../MAIN_UI/core/store.js';
import { isValidKeyId, isReservedKeyId } from '../MAIN_UI/core/keys.js';
import { createKeybindManager } from '../MAIN_UI/core/keybind-manager.js';

const base = { tool: { name: 'Chime', logoText: '♪' }, storage: { namespace: 'audit', version: 3 } };
function env(config = {}, url = 'http://localhost/') {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url, pretendToBeVisual: true });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  const ui = createMainUI({ ...base, ...config });
  ui.mount(document.getElementById('app'));
  return { dom, ui, doc: document, win: dom.window };
}
function memory(initial = {}) {
  const map = new Map(Object.entries(initial));
  return { map, getItem: (key) => map.get(key) ?? null, setItem: (key, value) => { map.set(key, value); return true; } };
}
function key(win, target, code, keyName = code, options = {}) {
  const ev = new win.KeyboardEvent('keydown', { code, key: keyName, bubbles: true, composed: true, cancelable: true, ...options });
  target.dispatchEvent(ev);
  return ev;
}

test('AUD-01 subset modifiers are valid; ordering, repetition and reserved keys are not', () => {
  for (const id of ['Shift+KeyA', 'Alt+KeyB', 'Ctrl+Shift+KeyK']) assert.equal(isValidKeyId(id), true, id);
  for (const id of ['Shift+Ctrl+KeyK', 'Ctrl+Ctrl+KeyK', 'Ctrl+KeyL']) assert.equal(isValidKeyId(id) && !isReservedKeyId(id), false, id);
});

test('AUD-01 subset modifiers load as defaults and survive persistence', () => {
  const storage = memory();
  const actions = [
    { id: 'shift', defaultKeys: ['Shift+KeyA'] },
    { id: 'alt', defaultKeys: ['Alt+KeyB'] },
    { id: 'combined', defaultKeys: ['Ctrl+Shift+KeyK'] },
  ];
  const store = createStore({ namespace: 'x', version: 1, storage });
  const manager = createKeybindManager({ actions, store });
  assert.equal(manager.getBinding('shift'), 'Shift+KeyA');
  assert.equal(manager.getBinding('alt'), 'Alt+KeyB');
  assert.equal(manager.getBinding('combined'), 'Ctrl+Shift+KeyK');
  assert.equal(manager.assign('shift', 'Alt+KeyB').status, 'duplicate');
  assert.equal(manager.assign('shift', 'Shift+Ctrl+KeyK').status, 'invalid');
  assert.equal(manager.assign('shift', 'Ctrl+KeyL').status, 'reserved');
  assert.equal(manager.assign('shift', 'Alt+KeyA').status, 'ok');
  const restored = createKeybindManager({ actions, store: createStore({ namespace: 'x', version: 1, storage }) });
  assert.equal(restored.getBinding('shift'), 'Alt+KeyA');
});

test('AUD-02 Shadow DOM text, select and editable input never fire tool shortcuts', () => {
  let calls = 0;
  const { ui, doc, win } = env({ actions: [{ id: 'go', defaultKeys: ['KeyG'], handler: () => calls++ }], slots: { isolated: true, tool(root) {
    root.innerHTML = '<input><select><option>x</option></select><div contenteditable="true"><span>edit</span></div><button>go</button>';
  } } });
  const root = doc.querySelector('.mui-tool-slot').shadowRoot;
  for (const node of [root.querySelector('input'), root.querySelector('select'), root.querySelector('span')]) key(win, node, 'KeyG', 'g');
  assert.equal(calls, 0);
  key(win, root.querySelector('button'), 'KeyG', 'g');
  assert.equal(calls, 1);
  ui.destroy();
});

test('AUD-03 UI controls and prevented keys keep their action; regular shortcut works', () => {
  let calls = 0;
  const { ui, doc, win } = env({ actions: [
    { id: 'enter', defaultKeys: ['Enter'], handler: () => calls++ },
    { id: 'arrow', defaultKeys: ['ArrowDown'], handler: () => calls++ },
    { id: 'space', defaultKeys: ['Space'], handler: () => calls++ },
    { id: 'plain', defaultKeys: ['KeyG'], handler: () => calls++ },
  ] });
  const button = doc.querySelector('.mui-lang-btn');
  key(win, button, 'Enter', 'Enter');
  key(win, button, 'Space', ' ');
  key(win, button, 'ArrowDown', 'ArrowDown');
  assert.equal(calls, 0);
  button.click(); // leave the language menu before testing an ordinary shortcut
  doc.body.addEventListener('keydown', (ev) => ev.preventDefault(), { once: true });
  key(win, doc.body, 'KeyG', 'g');
  assert.equal(calls, 0);
  key(win, doc.body, 'KeyG', 'g');
  assert.equal(calls, 1);
  ui.destroy();
});

test('AUD-03 a noninteractive tool region still receives its arrow shortcut', () => {
  let calls = 0;
  const { ui, doc, win } = env({ actions: [{ id: 'move', defaultKeys: ['ArrowUp'], handler: () => calls++ }],
    slots: { isolated: true, tool(root) { root.innerHTML = '<div role="region"><span>stage</span></div>'; } } });
  key(win, doc.querySelector('.mui-tool-slot').shadowRoot.querySelector('span'), 'ArrowUp');
  assert.equal(calls, 1);
  ui.destroy();
});

test('AUD-04 same-label controls retain identity and scroll across translations', () => {
  const config = { generalSettings: [
    { id: 'one', title: 'Same', render() {} }, { id: 'two', title: 'Same', render() {} },
  ] };
  const { ui, doc } = env(config);
  doc.querySelector('[data-mui-focus="general"]').click();
  const body = doc.querySelector('.mui-overlay--right .mui-drawer__body');
  const items = body.querySelectorAll('.mui-menu-item');
  assert.equal(items.length, 2);
  items[1].focus(); body.scrollTop = 47;
  for (const lang of ['ja', 'en', 'ko', 'zh', 'es']) {
    ui.setLanguage(lang);
    assert.equal(doc.activeElement, body.querySelectorAll('.mui-menu-item')[1], lang);
    assert.equal(body.scrollTop, 47, lang);
  }
  ui.setTheme('dark');
  assert.equal(doc.activeElement, body.querySelectorAll('.mui-menu-item')[1]);
  ui.destroy();
});

test('AUD-05 OBS never renders save-failure or host notice; normal view does', () => {
  const { ui, doc } = env({}, 'http://localhost/?obs=true');
  ui.storage.setItem = () => false;
  ui.store.set({ theme: 'dark' });
  ui.ctx.notify('host notice');
  assert.equal(doc.querySelector('.mui-toast-region').textContent, '');
  ui.destroy();
  const normal = env();
  normal.ui.storage.setItem = () => false;
  normal.ui.store.set({ theme: 'dark' });
  assert.notEqual(normal.doc.querySelector('.mui-toast-region').textContent, '');
  normal.ui.destroy();
});

test('AUD-06 nested arrays and objects survive; invalid entries reset alone', () => {
  const defaults = { choices: [{ label: 'A', value: 1 }, { label: 'B', value: 2 }], options: { enabled: true }, count: 2 };
  const saved = { choices: [{ label: 'Yes', value: 7 }, { label: 44, value: 8 }], options: { enabled: false }, count: null };
  const storage = memory({ 'x:tool:v1': JSON.stringify(saved) });
  const store = createStore({ namespace: 'x', version: 1, kind: 'tool', storage, defaults });
  assert.deepEqual(store.get('choices'), [{ label: 'Yes', value: 7 }, { label: 'B', value: 8 }]);
  assert.equal(store.get('options.enabled'), false);
  assert.equal(store.get('count'), 2);
  store.update('choices.0.value', 9);
  assert.equal(store.get('choices.0.value'), 9);
});

test('AUD-07 throwing slot cleanup cannot stop footer, drawers or remount', () => {
  let tools = 0, footers = 0, handlers = 0;
  const { ui, doc, win } = env({ actions: [{ id: 'go', defaultKeys: ['KeyG'], handler: () => handlers++ }], slots: {
    tool() { return () => { tools++; throw new Error('tool cleanup'); }; },
    footer() { return () => { footers++; throw new Error('footer cleanup'); }; },
  } });
  doc.querySelector('.mui-header__menu').click();
  assert.doesNotThrow(() => ui.destroy());
  assert.equal(tools, 1); assert.equal(footers, 1);
  assert.equal(doc.querySelector('.mui-root'), null);
  assert.doesNotThrow(() => ui.mount(doc.getElementById('app')));
  key(win, doc.body, 'KeyG', 'g'); assert.equal(handlers, 1);
  assert.doesNotThrow(() => ui.destroy());
  assert.equal(tools, 2); assert.equal(footers, 2);
  key(win, doc.body, 'KeyG', 'g'); assert.equal(handlers, 1);
});

test('AUD-02 IME and nested editable nodes inside Shadow DOM remain protected', () => {
  let calls = 0;
  const { ui, doc, win } = env({ actions: [{ id: 'go', defaultKeys: ['KeyG'], handler: () => calls++ }], slots: { isolated: true, tool(root) {
    root.innerHTML = '<div contenteditable="plaintext-only"><span>text</span></div><input><div role="textbox">custom</div><button>button</button>';
  } } });
  const root = doc.querySelector('.mui-tool-slot').shadowRoot;
  key(win, root.querySelector('span'), 'KeyG', 'g');
  key(win, root.querySelector('input'), 'KeyG', 'g', { isComposing: true, keyCode: 229 });
  key(win, root.querySelector('[role="textbox"]'), 'KeyG', 'g');
  assert.equal(calls, 0);
  key(win, root.querySelector('button'), 'KeyG', 'g');
  assert.equal(calls, 1);
  ui.destroy();
});

test('AUD-06 empty tool arrays use item templates, and malformed fields do not erase healthy data', () => {
  const defaults = { queue: [], matrix: [{ values: [] }], count: 2, visible: true };
  const arrayItems = { queue: { name: '', score: 0 }, 'matrix.*.values': 0 };
  const raw = '{"queue":[{"name":"one","score":5},{"name":55,"score":6}],"matrix":[{"values":[3,4]}],"count":null,"visible":false,"__proto__":{"hacked":true}}';
  const storage = memory({ 'x:tool:v1': raw });
  const store = createStore({ namespace: 'x', version: 1, kind: 'tool', storage, defaults, arrayItems });
  assert.deepEqual(store.get('queue'), [{ name: 'one', score: 5 }, { name: '', score: 6 }]);
  assert.deepEqual(store.get('matrix.0.values'), [3, 4]);
  assert.equal(store.get('count'), 2);
  assert.equal(store.get('visible'), false);
  assert.equal(store.get('__proto__'), undefined);
  store.update('queue.0.score', 7);
  assert.equal(store.get('queue.0.score'), 7);
  store.set({ count: Infinity, visible: true });
  assert.equal(store.get('count'), 2);
  assert.equal(store.get('queue.1.score'), 6);
  const restored = createStore({ namespace: 'x', version: 1, kind: 'tool', storage, defaults, arrayItems });
  assert.equal(restored.get('queue.0.score'), 7);
  storage.setItem('x:tool:v1', '{bad json');
  const damaged = createStore({ namespace: 'x', version: 1, kind: 'tool', storage, defaults, arrayItems });
  assert.deepEqual(damaged.get('queue'), []);
});

test('AUD-07 throwing drawer teardown runs once and leaves mount usable', () => {
  let ended = 0, calls = 0;
  const { ui, doc, win } = env({ actions: [{ id: 'go', defaultKeys: ['KeyG'], handler: () => calls++ }], generalSettings: [{
    id: 'extra', title: 'Extra', render() { return () => { ended++; throw new Error('drawer cleanup'); }; },
  }] });
  doc.querySelector('[data-mui-focus="general"]').click();
  doc.querySelector('.mui-overlay--right .mui-menu-item').click();
  assert.doesNotThrow(() => ui.destroy());
  assert.equal(ended, 1);
  assert.doesNotThrow(() => ui.destroy());
  assert.equal(ended, 1);
  ui.mount(doc.getElementById('app'));
  key(win, doc.body, 'KeyG', 'g');
  assert.equal(calls, 1);
  ui.destroy();
});

test('AUD-04 Back returns focus to the originating item after translated navigation', () => {
  const { ui, doc } = env({ generalSettings: [
    { id: 'one', title: 'Same', render() {} }, { id: 'two', title: 'Same', render() {} },
  ] });
  doc.querySelector('[data-mui-focus="general"]').click();
  const right = doc.querySelector('.mui-overlay--right');
  const body = right.querySelector('.mui-drawer__body');
  body.scrollTop = 55;
  const second = right.querySelectorAll('.mui-menu-item')[1];
  second.click();
  ui.setLanguage('es');
  right.querySelector('.mui-drawer__back').click();
  assert.equal(doc.activeElement, right.querySelectorAll('.mui-menu-item')[1]);
  assert.equal(body.scrollTop, 55);
  right.querySelector('.mui-drawer__close').click();
  assert.equal(doc.activeElement.dataset.muiFocus, 'general');
  ui.destroy();
});

test('AUD-06 a null array item template remains distinct from missing schema', () => {
  const storage = memory({ 'x:tool:v1': '{"nullable":[null,null],"numbers":[1,2]}' });
  const store = createStore({ namespace: 'x', version: 1, kind: 'tool', storage,
    defaults: { nullable: [], numbers: [] }, arrayItems: { nullable: null, numbers: 0 } });
  assert.deepEqual(store.get('nullable'), [null, null]);
  assert.deepEqual(store.get('numbers'), [1, 2]);
  store.set({ nullable: [null, 'wrong'] });
  assert.deepEqual(store.get('nullable'), [null, null]);
});
