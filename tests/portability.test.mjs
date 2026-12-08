import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const { createMainUI } = await import('../MAIN_UI/index.js');

// A deliberately different tool: another name, glyph, colour, storage
// namespace, action ids and a registered display-setting section.
const ALT_CONFIG = {
  tool: { id: 'chime', name: 'Chime', logoText: '♪', accentColor: '#DB2777' },
  storage: { namespace: 'chime', version: 2 },
  links: { toolsHubUrl: '' },
  actions: [
    { id: 'bang', labelKey: 'tool.action.bang', defaultKeys: ['KeyB'] },
    { id: 'hush', labelKey: 'tool.action.hush', defaultKeys: ['KeyH'] },
  ],
  strings: {
    en: { 'tool.action.bang': 'Bang', 'tool.action.hush': 'Hush' },
  },
  generalSettings: [
    {
      id: 'layout',
      title: 'Layout',
      render(body) {
        body.appendChild(document.createTextNode('tool-specific section'));
      },
    },
  ],
};

function makeEnv(config, { search = '' } = {}) {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', {
    url: `http://localhost/${search}`,
    pretendToBeVisual: true,
  });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  const ui = createMainUI(config);
  ui.mount(dom.window.document.getElementById('app'));
  return { dom, ui, doc: dom.window.document, win: dom.window };
}

function click(node) {
  node.dispatchEvent(new globalThis.window.MouseEvent('click', { bubbles: true }));
}

function press(win, init) {
  globalThis.document.body.dispatchEvent(
    new win.KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }),
  );
}

test('a different tool boots with its own name, glyph and colour', () => {
  const { doc, ui } = makeEnv(ALT_CONFIG);
  assert.equal(doc.querySelector('.mui-tool-name').textContent, 'Chime');
  assert.equal(doc.querySelector('.mui-logo').textContent, '♪');
  assert.equal(ui.root.style.getPropertyValue('--mui-accent').trim(), '#DB2777');
  assert.equal(doc.querySelector('.mui-header').querySelectorAll('.mui-icon-btn').length >= 3, true);
  assert.equal(ui.store.key, 'chime:mainui:v2');
  ui.destroy();
});

test('header keeps the fixed order and hides nothing', () => {
  const { doc, ui } = makeEnv(ALT_CONFIG);
  const header = doc.querySelector('.mui-header');
  const direct = [...header.children];
  assert.ok(direct[0].classList.contains('mui-header__menu'));
  assert.ok(direct[1].classList.contains('mui-logo'));
  assert.ok(direct[2].classList.contains('mui-tool-name'));
  assert.ok(direct[3].classList.contains('mui-tools-link'));
  assert.ok(direct[4].classList.contains('mui-header__spacer'));
  const actions = direct[5].querySelectorAll(':scope > *');
  assert.equal(actions.length, 3, 'language, theme and gear are always present');
  assert.ok(actions[0].querySelector('.mui-lang-btn'));
  assert.equal(direct[3].tagName, 'BUTTON', 'no hub URL -> not a link');
  assert.equal(direct[3].getAttribute('aria-disabled'), 'true');
  ui.destroy();
});

test('a configured tools hub URL renders a real link', () => {
  const { doc, ui } = makeEnv({ ...ALT_CONFIG, links: { toolsHubUrl: 'https://example.com/tools' } });
  const link = doc.querySelector('.mui-tools-link');
  assert.equal(link.tagName, 'A');
  assert.equal(link.getAttribute('href'), 'https://example.com/tools');
  assert.equal(link.getAttribute('rel'), 'noopener noreferrer');
  ui.destroy();
});

test('centre panel is completely empty', () => {
  const { doc, ui } = makeEnv(ALT_CONFIG);
  const panel = doc.querySelector('.mui-panel');
  assert.equal(panel.textContent.trim(), '');
  assert.equal(panel.querySelectorAll('button, img, svg').length, 0);
  assert.equal(doc.querySelector('.mui-footer-slot').textContent, '');
  ui.destroy();
});

test('left drawer hierarchy navigates, goes back and closes with Esc', () => {
  const { doc, win, ui } = makeEnv(ALT_CONFIG);
  click(doc.querySelector('.mui-header__menu'));
  const left = doc.querySelector('.mui-overlay--left');
  assert.ok(left.classList.contains('is-open'));
  assert.equal(doc.querySelector('.mui-drawer__title').textContent, 'Menu');

  const items = doc.querySelectorAll('.mui-overlay--left .mui-menu-item');
  assert.equal(items.length, 4);
  assert.equal(items[0].getAttribute('aria-disabled'), 'true');
  assert.ok(items[0].querySelector('.mui-menu-item__reason').textContent.length > 0);

  click(items[3]);
  assert.equal(doc.querySelector('.mui-drawer__title').textContent, 'Settings');
  assert.equal(doc.querySelector('.mui-drawer__back').hidden, false);

  click(doc.querySelectorAll('.mui-overlay--left .mui-menu-item')[0]);
  assert.equal(doc.querySelector('.mui-drawer__title').textContent, 'Key bindings');

  click(doc.querySelector('.mui-drawer__back'));
  assert.equal(doc.querySelector('.mui-drawer__title').textContent, 'Settings');
  click(doc.querySelector('.mui-drawer__back'));
  assert.equal(doc.querySelector('.mui-drawer__title').textContent, 'Menu');

  press(win, { key: 'Escape' });
  assert.equal(left.classList.contains('is-open'), false);
  ui.destroy();
});

test('only one drawer is open at a time', () => {
  const { doc, ui } = makeEnv(ALT_CONFIG);
  click(doc.querySelector('.mui-header__menu'));
  click(doc.querySelectorAll('.mui-icon-btn')[3]);
  assert.equal(doc.querySelector('.mui-overlay--left').classList.contains('is-open'), false);
  assert.equal(doc.querySelector('.mui-overlay--right').classList.contains('is-open'), true);
  assert.equal(doc.querySelectorAll('.mui-drawer__title')[1].textContent, 'Display settings');
  ui.destroy();
});

test('right drawer exposes shared settings and tool-registered sections', () => {
  const { doc, ui } = makeEnv(ALT_CONFIG);
  click(doc.querySelectorAll('.mui-icon-btn')[3]);
  const right = doc.querySelector('.mui-overlay--right');
  assert.equal(right.querySelectorAll('select').length, 2, 'language and theme');
  const toolItem = [...right.querySelectorAll('.mui-menu-item')].find((node) => node.textContent.includes('Layout'));
  assert.ok(toolItem, 'registered section is listed');
  click(toolItem);
  assert.match(right.textContent, /tool-specific section/);
  ui.destroy();
});

test('theme toggle persists and language switch updates the whole UI', () => {
  const { doc, win, ui } = makeEnv(ALT_CONFIG);
  click(doc.querySelectorAll('.mui-icon-btn')[2]);
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'dark');
  const saved = JSON.parse(win.localStorage.getItem('chime:mainui:v2'));
  assert.equal(saved.theme, 'dark');

  click(doc.querySelector('.mui-lang-btn'));
  const jaOption = [...doc.querySelectorAll('.mui-lang-option')].find((node) => node.textContent.includes('日本語'));
  click(jaOption);
  assert.equal(doc.documentElement.lang, 'ja');
  assert.equal(doc.querySelector('.mui-lang-btn').textContent, 'JA');
  assert.equal(JSON.parse(win.localStorage.getItem('chime:mainui:v2')).language, 'ja');

  click(doc.querySelector('.mui-header__menu'));
  assert.equal(doc.querySelector('.mui-drawer__title').textContent, 'メニュー');
  assert.match(doc.body.textContent, /配信モード起動/);
  ui.destroy();
});

test('key binding capture rejects duplicates and saves new keys', () => {
  const { doc, win, ui } = makeEnv(ALT_CONFIG);
  click(doc.querySelector('.mui-header__menu'));
  click(doc.querySelectorAll('.mui-overlay--left .mui-menu-item')[3]);
  click(doc.querySelectorAll('.mui-overlay--left .mui-menu-item')[0]);

  const hushRow = () => doc.querySelector('[data-action="hush"]');
  click(hushRow().querySelector('.mui-keybind-register'));
  assert.equal(hushRow().querySelector('.mui-keybind-register').textContent, 'Press a key…');
  press(win, { code: 'KeyB', key: 'b' });
  assert.match(hushRow().textContent, /already assigned to “Bang”/);
  assert.equal(ui.keybinds.getBinding('hush'), 'KeyH', 'no silent overwrite');

  click(hushRow().querySelector('.mui-keybind-register'));
  press(win, { code: 'KeyJ', key: 'j' });
  assert.equal(ui.keybinds.getBinding('hush'), 'KeyJ');
  const saved = JSON.parse(win.localStorage.getItem('chime:mainui:v2'));
  assert.equal(saved.keybinds.bindings.hush, 'KeyJ');

  click(hushRow().querySelector('.mui-keybind-register'));
  press(win, { key: 'Escape' });
  assert.equal(hushRow().classList.contains('is-capturing'), false);
  ui.destroy();
});

test('key bindings restore defaults and never fire while typing', () => {
  const { doc, win, ui } = makeEnv(ALT_CONFIG);
  ui.keybinds.assign('hush', 'KeyJ');
  ui.keybinds.restoreDefaults();
  assert.equal(ui.keybinds.getBinding('hush'), 'KeyH');

  const input = doc.createElement('input');
  doc.body.appendChild(input);
  input.focus();
  assert.equal(ui.keybinds.matchEvent({ code: 'KeyB', key: 'b', target: input }), null);
  assert.equal(ui.keybinds.matchEvent({ code: 'KeyB', key: 'b', target: doc.body }).id, 'bang');

  click(doc.querySelector('.mui-header__menu'));
  press(win, { code: 'KeyB', key: 'b' });
  assert.equal(doc.querySelector('.mui-toast-region').textContent, '', 'drawers suspend shortcuts');

  press(win, { key: 'Escape' });
  press(win, { code: 'KeyB', key: 'b' });
  assert.equal(doc.querySelector('.mui-toast-region').textContent, 'This action is not connected yet.');
  ui.destroy();
});

test('broadcast background applies to the shared frame', () => {
  const { doc, ui } = makeEnv(ALT_CONFIG);
  const stage = doc.querySelector('.mui-stage');
  assert.equal(stage.dataset.bg, 'normal');
  ui.store.set({
    broadcast: { screenBackground: 'green', applyToNormalView: true, panelEnabled: false, panelOpacity: 45 },
  });
  ui.applyStage();
  assert.equal(stage.dataset.bg, 'green');
  assert.equal(doc.querySelector('.mui-panel').dataset.enabled, 'off');
  assert.equal(doc.querySelector('.mui-panel__bg').style.opacity, '0.45');
  ui.destroy();
});

test('OBS frame hides the header but keeps an exit control', () => {
  const { doc, ui } = makeEnv(ALT_CONFIG, { search: '?obs=true' });
  assert.equal(doc.querySelector('.mui-header'), null);
  const exit = doc.querySelector('.mui-obs-exit');
  assert.ok(exit);
  assert.equal(exit.textContent, 'Exit broadcast display');
  assert.ok(doc.querySelector('.mui-panel'));
  ui.destroy();
});
