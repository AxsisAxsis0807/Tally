import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, DUPLICATE_MODES, createPresetState, currentPreset, selectPreset, addPreset, renamePreset, duplicatePreset, toggleFavorite, removePreset, movePreset } from '../TOOL_UI/presets.js';
import { label } from '../TOOL_UI/preview-i18n.js';

test('preset state starts with one current saved preset', () => {
 const s = createPresetState();
 assert.equal(s.items.length, 1);
 assert.equal(s.currentId, s.items[0].id);
 assert.equal(currentPreset(s).name, 'シンプル');
 assert.equal(TEMPLATES.length, 6);
 assert.equal(DUPLICATE_MODES.length, 2);
});

test('create, rename, select and favorite stay independent', () => {
 let s = createPresetState();
 s = addPreset(s, 'RP管理', 'rp');
 assert.equal(s.items.length, 2);
 assert.equal(currentPreset(s).name, 'RP管理');
 const rp = s.currentId;
 s = renamePreset(s, rp, '  RP  ');
 assert.equal(currentPreset(s).name, 'RP');
 assert.equal(currentPreset(s).saved, 'draft');
 const before = currentPreset(s).name;
 s = renamePreset(s, rp, '   ');
 assert.equal(currentPreset(s).name, before);
 s = toggleFavorite(s, rp);
 assert.equal(currentPreset(s).favorite, true);
 s = selectPreset(s, s.items[0].id);
 assert.equal(currentPreset(s).name, 'シンプル');
 assert.equal(s.items[1].favorite, true);
 s = selectPreset(s, '__proto__');
 assert.equal(currentPreset(s).name, 'シンプル');
});

test('duplicate creates independent preset with its own id and suffix', () => {
 let s = createPresetState();
 const id = s.currentId;
 s = duplicatePreset(s, id, 'settings');
 assert.equal(s.items.length, 2);
 assert.notEqual(s.currentId, id);
 assert.ok(currentPreset(s).name.startsWith('シンプル'));
 assert.equal(currentPreset(s).saved, 'draft');
 s = duplicatePreset(s, s.currentId, 'full');
 assert.equal(s.items.length, 3);
 assert.ok(currentPreset(s).name.includes('完全複製'));
 s.items[1].name = 'changed';
 assert.notEqual(s.items[2].name, 'changed');
});

test('last preset cannot be removed and current follows removal', () => {
 let s = createPresetState();
 s = removePreset(s, s.currentId);
 assert.equal(s.items.length, 1);
 s = addPreset(s, 'B', 'simple');
 const second = s.currentId;
 s = removePreset(s, second);
 assert.equal(s.items.length, 1);
 assert.equal(s.currentId, s.items[0].id);
});

test('move reorders without losing presets and ignores edges', () => {
 let s = createPresetState();
 s = addPreset(s, 'B', 'simple');
 s = addPreset(s, 'C', 'simple');
 const names = () => s.items.map((item) => item.name);
 s = movePreset(s, s.items[2].id, -1);
 assert.deepEqual(names().slice(1), ['C', 'B']);
 const stable = s;
 s = movePreset(s, s.items[0].id, -1);
 assert.equal(s, stable);
 s = movePreset(s, s.items[2].id, 1);
 assert.equal(s, stable);
 assert.equal(movePreset(s, '__proto__', 1), stable);
});

test('all preset and template labels exist in five languages', () => {
 for (const lang of ['ja','en','ko','zh','es']) {
  for (const key of ['ps_current','ps_saved','ps_draft','ps_rename','ps_name','ps_apply','ps_list','ps_favorite','ps_delete','ps_duplicateSettings','ps_duplicateFull','ps_templates','ps_note','ps_newHint','ps_moveUp','ps_moveDown']) assert.notEqual(label(lang, key), key);
  for (const template of TEMPLATES) {
   assert.notEqual(label(lang, 'tpl_' + template), 'tpl_' + template);
   assert.notEqual(label(lang, 'tpl_' + template + 'Desc'), 'tpl_' + template + 'Desc');
  }
 }
});
