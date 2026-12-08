import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const { createMainUI } = await import('../MAIN_UI/index.js');
const { dictionaries } = await import('../MAIN_UI/i18n/index.js');
const { LANGUAGES } = await import('../MAIN_UI/core/i18n.js');

const root = new URL('..', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

const BASE_CONFIG = {
  tool: { id: 'chime', name: 'Chime', logoText: '♪', accentColor: '#DB2777' },
  storage: { namespace: 'chime', version: 2 },
  links: { toolsHubUrl: '' },
  actions: [
    { id: 'bang', labelKey: 'tool.action.bang', defaultKeys: ['KeyB'] },
    { id: 'hush', labelKey: 'tool.action.hush', defaultKeys: ['KeyH'] },
  ],
  strings: {
    en: { 'tool.action.bang': 'Bang', 'tool.action.hush': 'Hush' },
    ja: { 'tool.action.bang': 'バン', 'tool.action.hush': 'シーン' },
  },
};

function makeEnv(config = BASE_CONFIG, { search = '', storage } = {}) {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', {
    url: `http://localhost/${search}`,
    pretendToBeVisual: true,
  });
  if (storage) {
    Object.defineProperty(dom.window, 'localStorage', { value: storage, configurable: true });
  }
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

function openKeybinds(doc, win) {
  click(doc.querySelector('.mui-header__menu'));
  const settings = [...doc.querySelectorAll('.mui-overlay--left .mui-menu-item')]
    .find((node) => node.textContent.includes('Settings'));
  click(settings);
  click(doc.querySelectorAll('.mui-overlay--left .mui-menu-item')[0]);
  assert.match(doc.querySelector('.mui-overlay--left .mui-drawer__title').textContent, /Key bindings/);
  void win;
}

// UI-03 -------------------------------------------------------------------
test('panel opacity reaches 0% without fading tool content', () => {
  const config = {
    ...BASE_CONFIG,
    slots: {
      tool: (container) => {
        const node = document.createElement('span');
        node.textContent = 'TOOL CONTENT';
        container.appendChild(node);
      },
    },
  };
  const { doc, ui } = makeEnv(config);
  ui.store.set({ broadcast: { panelOpacity: 0 } });
  ui.applyStage();

  const panel = doc.querySelector('.mui-panel');
  const background = panel.querySelector('.mui-panel__bg');
  assert.equal(background.style.opacity, '0');
  assert.equal(panel.style.opacity, '', 'the panel itself carries no opacity');
  assert.equal(background.textContent, '', 'the faded layer holds no content');
  const slot = panel.querySelector('.mui-tool-slot');
  assert.equal(slot.textContent, 'TOOL CONTENT');
  assert.equal(background.contains(slot), false);
  assert.equal(panel.contains(slot), true);
  ui.destroy();
});

// UI-04 -------------------------------------------------------------------
test('OBS transparent background leaves no opaque surface behind', () => {
  const { doc, ui } = makeEnv(BASE_CONFIG, { search: '?obs=true' });
  ui.store.set({ broadcast: { screenBackground: 'transparent' } });
  ui.applyStage();

  assert.equal(doc.documentElement.classList.contains('mui-obs-transparent'), true);
  assert.equal(doc.querySelector('.mui-stage').dataset.bg, 'transparent');
  assert.equal(doc.querySelector('.mui-stage').dataset.obs, 'on');

  const css = read('MAIN_UI/styles/base.css');
  assert.match(css, /html\.mui-obs-transparent,\s*\nhtml\.mui-obs-transparent body,/);
  assert.match(css, /html\.mui-obs-transparent \.mui-root \{\s*\n\s*background: transparent;/);
  // The checkerboard is a normal-browser aid and is dropped in the capture.
  assert.match(css, /\.mui-root\.mui-obs \.mui-stage\[data-bg="transparent"\] \{\s*\n\s*background-image: none;/);

  ui.destroy();
  assert.equal(doc.documentElement.classList.contains('mui-obs-transparent'), false);
});

test('a normal browser keeps its themed background and the transparency aid', () => {
  const { doc, ui } = makeEnv(BASE_CONFIG);
  ui.store.set({ broadcast: { screenBackground: 'transparent' } });
  ui.applyStage();
  assert.equal(doc.documentElement.classList.contains('mui-obs-transparent'), false);
  ui.destroy();
});

// UI-06 -------------------------------------------------------------------
test('broadcast background does not change the normal screen by default', () => {
  const { doc, ui } = makeEnv(BASE_CONFIG);
  const stage = doc.querySelector('.mui-stage');
  assert.equal(stage.dataset.bg, 'normal');

  ui.store.set({ broadcast: { screenBackground: 'green' } });
  ui.applyStage();
  assert.equal(stage.dataset.bg, 'normal', 'the normal screen keeps the theme background');
  assert.equal(ui.store.get('broadcast.screenBackground'), 'green', 'the choice is still stored');

  ui.store.set({ broadcast: { applyToNormalView: true } });
  ui.applyStage();
  assert.equal(stage.dataset.bg, 'green', 'applying it to the normal screen is explicit');

  ui.store.set({ broadcast: { applyToNormalView: false } });
  ui.applyStage();
  assert.equal(stage.dataset.bg, 'normal');
  ui.destroy();
});

test('the OBS display always uses the chosen background', () => {
  const { doc, ui } = makeEnv(BASE_CONFIG, { search: '?obs=true' });
  ui.store.set({ broadcast: { screenBackground: 'blue' } });
  ui.applyStage();
  assert.equal(doc.querySelector('.mui-stage').dataset.bg, 'blue');
  ui.destroy();
});

test('broadcast settings show a preview next to the normal-screen switch', () => {
  const { doc, ui } = makeEnv(BASE_CONFIG);
  ui.store.set({ broadcast: { screenBackground: 'green' } });
  click(doc.querySelector('.mui-header__menu'));
  const settings = [...doc.querySelectorAll('.mui-overlay--left .mui-menu-item')]
    .find((node) => node.textContent.includes('Settings'));
  click(settings);
  const broadcastItem = [...doc.querySelectorAll('.mui-overlay--left .mui-menu-item')]
    .find((node) => node.textContent.includes('Broadcast display'));
  click(broadcastItem);

  const preview = doc.querySelector('.mui-preview__screen');
  assert.ok(preview, 'a background preview exists');
  assert.equal(preview.dataset.bg, 'green');
  assert.equal(doc.querySelector('.mui-stage').dataset.bg, 'normal', 'preview does not repaint the normal screen');
  assert.ok(doc.body.textContent.includes('Apply to the normal screen too'));
  assert.ok(doc.body.textContent.includes('Background preview'));
  ui.destroy();
});

// UI-08 / UI-17 ----------------------------------------------------------
test('the tools label is never abbreviated in any language', () => {
  for (const language of LANGUAGES) {
    assert.equal(typeof dictionaries[language.code]['header.otherTools'], 'string', language.code);
    assert.equal(
      Object.prototype.hasOwnProperty.call(dictionaries[language.code], 'header.otherToolsShort'),
      false,
      `${language.code} still ships a short label`,
    );
  }
  assert.equal(read('MAIN_UI/components/header.js').includes('otherToolsShort'), false);
  assert.equal(read('MAIN_UI/styles/responsive.css').includes('otherToolsShort'), false);

  const { doc, ui } = makeEnv(BASE_CONFIG);
  click(doc.querySelector('.mui-lang-btn'));
  click([...doc.querySelectorAll('.mui-lang-option')].find((node) => node.textContent.includes('日本語')));
  const link = doc.querySelector('.mui-tools-link');
  assert.equal(link.textContent.trim(), 'その他のツール');
  assert.equal(doc.querySelector('.mui-tools-link__short'), null);
  assert.equal(doc.querySelector('.mui-tools-link__full'), null);
  ui.destroy();
});

// UI-09 -------------------------------------------------------------------
test('holding a key while registering never sets a binding', () => {
  const { doc, win, ui } = makeEnv(BASE_CONFIG);
  openKeybinds(doc, win);

  const row = () => doc.querySelector('[data-action="hush"]');
  click(row().querySelector('.mui-keybind-register'));
  press(win, { code: 'KeyJ', key: 'j', repeat: true });
  assert.equal(ui.keybinds.getBinding('hush'), 'KeyH', 'auto-repeat is ignored');
  assert.equal(row().classList.contains('is-capturing'), true, 'capture keeps waiting for a real press');

  press(win, { code: 'KeyJ', key: 'j' });
  assert.equal(ui.keybinds.getBinding('hush'), 'KeyJ');
  ui.destroy();
});

// UI-10 -------------------------------------------------------------------
test('a failed save notifies the user and keeps working in memory', () => {
  const throwing = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('quota'); },
    removeItem() { throw new Error('blocked'); },
  };
  const { doc, ui } = makeEnv(BASE_CONFIG, { storage: throwing });
  assert.equal(ui.storage.available, false);

  assert.doesNotThrow(() => ui.store.set({ theme: 'dark' }));
  assert.equal(ui.store.get('theme'), 'dark', 'the value is still applied in memory');
  assert.match(doc.querySelector('.mui-toast-region').textContent, /could not be saved/);

  for (const language of LANGUAGES) {
    assert.equal(typeof dictionaries[language.code]['status.saveFailed'], 'string', language.code);
  }
  ui.destroy();
});

// UI-11 -------------------------------------------------------------------
test('a language refresh keeps the settings hierarchy and Back goes one level up', () => {
  const { doc, win, ui } = makeEnv(BASE_CONFIG);
  openKeybinds(doc, win);

  ui.setLanguage('ja');
  const left = doc.querySelector('.mui-overlay--left');
  assert.equal(left.querySelector('.mui-drawer__title').textContent, 'キー割り当て');
  assert.equal(left.querySelector('.mui-drawer__back').hidden, false);

  click(left.querySelector('.mui-drawer__back'));
  assert.equal(left.querySelector('.mui-drawer__title').textContent, '設定');
  click(left.querySelector('.mui-drawer__back'));
  assert.equal(left.querySelector('.mui-drawer__title').textContent, 'メニュー');
  ui.destroy();
});

// UI-15 -------------------------------------------------------------------
test('tool section titles resolve titleKey in the list and the page, live', () => {
  const config = {
    ...BASE_CONFIG,
    generalSettings: [
      {
        id: 'layout',
        titleKey: 'tool.section.layout',
        render(body) {
          body.appendChild(globalThis.document.createTextNode('layout body'));
        },
      },
      { id: 'plain', title: 'Plain section', render() {} },
    ],
    strings: {
      ...BASE_CONFIG.strings,
      ja: { ...BASE_CONFIG.strings.ja, 'tool.section.layout': 'レイアウト' },
      en: { ...BASE_CONFIG.strings.en, 'tool.section.layout': 'Layout' },
    },
  };
  const { doc, ui } = makeEnv(config);
  const right = doc.querySelector('.mui-overlay--right');
  click(doc.querySelectorAll('.mui-icon-btn')[3]);

  const label = () => [...right.querySelectorAll('.mui-menu-item')]
    .find((node) => node.textContent.includes('Layout') || node.textContent.includes('レイアウト'));
  assert.ok(label());
  assert.ok(right.textContent.includes('Plain section'), 'literal title still works');

  ui.setLanguage('ja');
  assert.ok(label(), 'list label follows the language');
  assert.match(label().textContent, /レイアウト/);

  click(label());
  assert.equal(right.querySelector('.mui-drawer__title').textContent, 'レイアウト');

  ui.setLanguage('en');
  assert.equal(right.querySelector('.mui-drawer__title').textContent, 'Layout', 'page title follows too');
  ui.destroy();
});

// UI-16 -------------------------------------------------------------------
test('the OBS exit control stays out of the capture and Esc still exits', () => {
  const { doc, win, ui } = makeEnv(BASE_CONFIG, { search: '?obs=true' });
  const exit = doc.querySelector('.mui-obs-exit');
  assert.ok(exit);
  assert.equal(exit.classList.contains('is-visible'), false, 'no control drawn into the capture');

  win.dispatchEvent(new win.Event('pointermove'));
  assert.equal(exit.classList.contains('is-visible'), true, 'revealed for a real pointer');

  let exits = 0;
  ui.exitObsMode = () => { exits += 1; };
  press(win, { key: 'Escape' });
  assert.equal(exits, 1);

  const css = read('MAIN_UI/styles/settings.css');
  assert.match(css, /\.mui-obs-exit \{[\s\S]*?opacity: 0;[\s\S]*?pointer-events: none;/);
  ui.destroy();
});

test('the OBS capture never shows a shortcut notice', () => {
  const { doc, win, ui } = makeEnv(BASE_CONFIG, { search: '?obs=true' });
  press(win, { code: 'KeyB', key: 'b' });
  assert.equal(doc.querySelector('.mui-toast-region').textContent, '');
  ui.destroy();
});

// UI-18 -------------------------------------------------------------------
test('interactive controls keep at least a 44px touch target', () => {
  assert.match(read('MAIN_UI/styles/tokens.css'), /--mui-control-h: 44px;/);
  const settings = read('MAIN_UI/styles/settings.css');
  assert.match(settings, /\.mui-button \{[\s\S]*?min-height: var\(--mui-control-h\);/);
  assert.match(settings, /\.mui-select \{[\s\S]*?min-height: var\(--mui-control-h\);/);
  assert.match(settings, /\.mui-color \{[\s\S]*?height: var\(--mui-control-h\);/);
  assert.match(settings, /\.mui-slider \{[\s\S]*?height: var\(--mui-control-h\);/);
  // The switch keeps its 46x28 look but owns a 48px-tall tap area.
  assert.match(settings, /\.mui-switch \{[\s\S]*?position: relative;/);
  assert.match(settings, /\.mui-switch::after \{[\s\S]*?inset: -10px -6px;/);
  const header = read('MAIN_UI/styles/header.css');
  assert.match(header, /\.mui-lang-option \{[\s\S]*?min-height: var\(--mui-control-h\);/);
  assert.match(header, /\.mui-tools-link \{[\s\S]*?min-height: var\(--mui-control-h\);/);
});

// UI-19 -------------------------------------------------------------------
test('a long tool name cannot push the header actions away', () => {
  const longName = 'Tally Counter Deluxe Pro Max';
  const config = {
    ...BASE_CONFIG,
    tool: { id: 'tallycounter', name: longName, logoText: '#', accentColor: '#2563EB' },
    storage: { namespace: 'tallycounter', version: 1 },
  };
  const { doc, ui } = makeEnv(config);
  const name = doc.querySelector('.mui-tool-name');
  assert.equal(name.textContent, longName);
  assert.equal(name.getAttribute('title'), longName, 'the full name stays reachable');
  assert.equal(doc.querySelectorAll('.mui-header__actions > *').length, 3);
  assert.equal(doc.querySelector('.mui-tools-link').textContent.trim(), 'Other tools');
  assert.equal(doc.querySelector('.mui-header__spacer') !== null, true, 'the spacer absorbs nothing and shrinks');

  const header = read('MAIN_UI/styles/header.css');
  assert.match(header, /\.mui-tool-name \{[\s\S]*?min-width: 0;/);
  assert.match(header, /\.mui-tools-link \{[\s\S]*?flex: none;/);
  assert.match(header, /\.mui-tool-name \{[\s\S]*?text-overflow: ellipsis;/);
  ui.destroy();
});

// Regression --------------------------------------------------------------
test('the centre stays empty with the fixed panel structure', () => {
  const { doc, ui } = makeEnv(BASE_CONFIG);
  const panel = doc.querySelector('.mui-panel');
  assert.equal(panel.textContent.trim(), '');
  assert.equal(panel.querySelectorAll('button, img, svg').length, 0);
  assert.equal(panel.firstElementChild.className, 'mui-panel__bg');
  assert.equal(doc.querySelector('.mui-footer-slot').textContent, '');
  ui.destroy();
});
