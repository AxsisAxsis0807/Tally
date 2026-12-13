import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { REMOTE_LAYOUTS, OVERLAY_BACKGROUNDS, OVERLAY_QUERY, REMOTE_QUERY } from '../TOOL_UI/broadcast-model.js';
import { renderRemote } from '../TOOL_UI/remote-view.js';
import { label } from '../TOOL_UI/preview-i18n.js';

test('broadcast constants keep overlay view-only and five remote layouts', () => {
 assert.equal(REMOTE_LAYOUTS.length, 5);
 assert.equal(OVERLAY_BACKGROUNDS.length, 4);
 assert.equal(OVERLAY_QUERY, '?obs=true');
 assert.equal(REMOTE_QUERY, '?remote=true');
});

test('remote view renders counters and disabled controls without ads or feedback', () => {
 const dom = new JSDOM('<!doctype html><html lang="ja"><body><div id="root"></div></body></html>');
 const { document } = dom.window;
 const root = document.getElementById('root');
 const t = (key) => label('ja', key);
 renderRemote(root, document, t);
 assert.ok(root.classList.contains('tally-remote'));
 assert.equal(root.querySelectorAll('.tally-remote-counter').length, 2);
 assert.ok(root.textContent.includes('67'));
 const buttons = [...root.querySelectorAll('button')];
 assert.ok(buttons.length >= 6);
 assert.ok(buttons.every((b) => b.disabled));
 assert.equal(root.querySelectorAll('[data-ad]').length, 0);
 assert.ok(root.textContent.includes('Tally リモート'));
});

test('all broadcast and remote labels exist in five languages', () => {
 for (const lang of ['ja','en','ko','zh','es']) {
  for (const key of ['bc_note','bc_overlay','bc_remote','bc_permission','bc_allowControl','bc_viewOnly','bc_disconnect','bc_qr','bc_layout','rv_title','rv_badge','rv_custom','rv_note']) assert.notEqual(label(lang, key), key);
  for (const layout of REMOTE_LAYOUTS) assert.notEqual(label(lang, 'rl_' + layout), 'rl_' + layout);
 }
});
