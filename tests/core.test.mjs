import test from 'node:test';
import assert from 'node:assert/strict';

import {
  eventToKeyId, formatKeyId, shouldIgnoreKeyEvent, keyIdModifiers,
} from '../MAIN_UI/core/keys.js';
import { createI18n, detectLanguage, LANGUAGES } from '../MAIN_UI/core/i18n.js';
import { dictionaries } from '../MAIN_UI/i18n/index.js';
import { createStore, DEFAULT_SETTINGS, storageKey } from '../MAIN_UI/core/store.js';
import { createSafeStorage } from '../MAIN_UI/core/storage.js';

function keyEvent(partial) {
  return { code: 'KeyA', key: 'a', repeat: false, isComposing: false, ...partial };
}

test('key ids keep modifier order, numpad and typing distinctions', () => {
  assert.equal(eventToKeyId(keyEvent({ code: 'KeyA', shiftKey: true, ctrlKey: true })), 'Ctrl+Shift+KeyA');
  assert.equal(eventToKeyId(keyEvent({ code: 'Numpad1' })), 'Numpad1');
  assert.equal(eventToKeyId(keyEvent({ code: 'Digit1' })), 'Digit1');
  assert.equal(eventToKeyId(keyEvent({ code: 'NumpadAdd' })), 'NumpadAdd');
  assert.equal(eventToKeyId(keyEvent({ code: 'ArrowUp' })), 'ArrowUp');
  assert.equal(eventToKeyId(keyEvent({ code: 'ControlLeft', ctrlKey: true })), null);
});

test('key ids format for display', () => {
  const t = (key) => (key === 'key.numpad' ? 'Numpad' : key);
  assert.equal(formatKeyId('Ctrl+Shift+KeyK', t), 'Ctrl + Shift + K');
  assert.equal(formatKeyId('Numpad7', t), 'Numpad 7');
  assert.equal(formatKeyId('ArrowDown', t), '↓');
  assert.equal(formatKeyId(null, t), 'keybinds.unset');
  assert.deepEqual(keyIdModifiers('Ctrl+Shift+KeyK'), ['Ctrl', 'Shift']);
});

test('typing, IME, repeat and modifier-only presses are suppressed', () => {
  assert.equal(shouldIgnoreKeyEvent(keyEvent({}), { tagName: 'INPUT' }), true);
  assert.equal(shouldIgnoreKeyEvent(keyEvent({}), { tagName: 'TEXTAREA' }), true);
  assert.equal(shouldIgnoreKeyEvent(keyEvent({ isComposing: true }), { tagName: 'DIV' }), true);
  assert.equal(shouldIgnoreKeyEvent(keyEvent({ repeat: true }), { tagName: 'DIV' }), true);
  assert.equal(shouldIgnoreKeyEvent(keyEvent({}), { isContentEditable: true }), true);
  assert.equal(shouldIgnoreKeyEvent(keyEvent({}), { tagName: 'DIV' }), false);
});

test('language detection covers the five languages and falls back to English', () => {
  assert.equal(detectLanguage('ja-JP'), 'ja');
  assert.equal(detectLanguage('en-GB'), 'en');
  assert.equal(detectLanguage('ko-KR'), 'ko');
  assert.equal(detectLanguage('zh-CN'), 'zh');
  assert.equal(detectLanguage('zh-Hans'), 'zh');
  assert.equal(detectLanguage('zh-TW'), 'en');
  assert.equal(detectLanguage('fr-FR'), 'en');
  assert.equal(detectLanguage(undefined), 'en');
});

test('every dictionary has exactly the English key set', () => {
  const baseKeys = Object.keys(dictionaries.en).sort();
  for (const language of LANGUAGES) {
    assert.deepEqual(Object.keys(dictionaries[language.code]).sort(), baseKeys, language.code);
  }
});

test('translations fall back to English and interpolate', () => {
  const i18n = createI18n({ lang: 'ja', dicts: dictionaries });
  assert.equal(i18n.t('menu.settings'), '設定');
  i18n.setLang('es');
  assert.equal(i18n.t('menu.settings'), 'Ajustes');
  assert.match(i18n.t('keybinds.duplicate', { action: 'X' }), /X/);
  assert.equal(i18n.t('does.not.exist'), 'does.not.exist');
  i18n.setLang('klingon');
  assert.equal(i18n.lang, 'es', 'unsupported languages are ignored');
});

test('tool strings merge over shared dictionaries', () => {
  const i18n = createI18n({
    lang: 'ja',
    dicts: dictionaries,
    strings: { ja: { 'tool.action.x': 'ツール固有' } },
  });
  assert.equal(i18n.t('tool.action.x'), 'ツール固有');
  assert.equal(i18n.t('menu.settings'), '設定');
});

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
    map,
  };
}

test('store persists under a versioned namespace and ignores unknown keys', () => {
  const storage = memoryStorage();
  const store = createStore({ namespace: 'demo', version: 3, storage });
  assert.equal(store.key, 'demo:mainui:v3');
  assert.equal(storageKey('demo', 3), 'demo:mainui:v3');
  store.set({ theme: 'dark', broadcast: { panelOpacity: 40 } });
  const raw = JSON.parse(storage.getItem('demo:mainui:v3'));
  assert.equal(raw.theme, 'dark');
  assert.equal(raw.broadcast.panelOpacity, 40);
  assert.equal(raw.broadcast.screenBackground, 'normal', 'merged with defaults');

  storage.setItem('demo:mainui:v3', JSON.stringify({ theme: 'dark', evil: { injected: true } }));
  const reloaded = createStore({ namespace: 'demo', version: 3, storage });
  assert.equal(reloaded.get('evil', undefined), undefined);
  assert.equal(reloaded.get('theme'), 'dark');
});

test('corrupt or unavailable storage never throws', () => {
  const storage = memoryStorage({ 'demo:mainui:v1': '{not json' });
  const store = createStore({ namespace: 'demo', version: 1, storage });
  assert.equal(store.get('theme'), null);
  assert.equal(store.get('broadcast.panelOpacity'), 100);

  const throwing = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('quota'); },
    removeItem() {},
  };
  const safe = createSafeStorage({ localStorage: throwing });
  assert.equal(safe.available, false);
  assert.equal(safe.getItem('x'), null);
  assert.equal(safe.setItem('x', 'y'), false);
  const store2 = createStore({ namespace: 'demo', version: 1, storage: safe });
  assert.doesNotThrow(() => store2.set({ theme: 'light' }));
  assert.equal(store2.get('theme'), 'light');
  assert.deepEqual(Object.keys(DEFAULT_SETTINGS).includes('broadcast'), true);
});
