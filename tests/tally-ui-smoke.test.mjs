import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { setPreviewContext, deletePreviewContext } from '../TOOL_UI/preview-registry.js';
import { createPreviewSettings } from '../TOOL_UI/preview-model.js';
import { createToolSettings } from '../TOOL_UI/settings-model.js';
import { appendCounterSettings, appendCheckpointSettings, appendTimerSettings, appendStatsSettings, appendLockSettings } from '../TOOL_UI/settings-pages.js';
import { appendAnimationSettings } from '../TOOL_UI/animation-settings.js';
import { playEffect } from '../TOOL_UI/animations.js';
import { appendAccountScreen } from '../TOOL_UI/account-screen.js';
import { appendAdminScreen } from '../TOOL_UI/admin-screen.js';
import { appendBroadcastScreen } from '../TOOL_UI/broadcast-screen.js';
import { appendPresetScreen } from '../TOOL_UI/presets-screen.js';
import { appendDisplaySettings } from '../TOOL_UI/display-settings.js';
import { appendLayoutEditor } from '../TOOL_UI/layout-editor.js';

// The normal-view module imports ?inline CSS, which Node cannot load directly.
// This harness supplies the same context shape to the Tally settings pages.
function mount() {
 const dom = new JSDOM('<!doctype html><html lang="ja"><body><div id="host"></div><div id="settings"></div></body></html>', { url: 'http://localhost/' });
 const { document } = dom.window;
 const host = document.getElementById('host');
 const root = document.createElement('div');
 root.className = 'tally-preview';
 root.innerHTML = '<div class="tally-fx-layer"></div><div class="tally-counters"><section class="tally-counter"><div class="tally-number">67</div></section></div>';
 host.append(root);
 let renders = 0;
 const ctx = { doc: document, root, settings: createPreviewSettings(), toolSettings: createToolSettings(), obs: false, requestRender: () => { renders += 1; } };
 setPreviewContext(document, ctx);
 return { document, host, root, ctx, renders: () => renders, cleanup: () => deletePreviewContext(document) };
}

test('all Tally settings pages build into the drawer body', () => {
 const { document, cleanup } = mount();
 const body = document.getElementById('settings');
 appendCounterSettings(body, document);
 appendCheckpointSettings(body, document);
 appendTimerSettings(body, document);
 appendStatsSettings(body, document);
 appendAnimationSettings(body, document);
 appendLockSettings(body, document);
 assert.ok(body.querySelectorAll('details').length > 5);
 assert.ok(body.querySelectorAll('input').length > 10);
 assert.ok(body.querySelectorAll('select').length > 0);
 cleanup();
});

test('counter page updates preview name, sub counter and panel', () => {
 const { document, root, ctx, renders, cleanup } = mount();
 const body = document.getElementById('settings');
 appendCounterSettings(body, document);
 const nameInput = body.querySelector('input[type=text][aria-label="名称"]');
 nameInput.value = 'RP';
 nameInput.dispatchEvent(new document.defaultView.Event('input'));
 assert.equal(ctx.settings.main.name, 'RP');
 assert.equal(renders() > 0, true);
 const sub = body.querySelector('input[type=checkbox]');
 sub.checked = true;
 sub.dispatchEvent(new document.defaultView.Event('change'));
 assert.equal(ctx.settings.sub, true);
 const panel = body.querySelector('select[aria-label="操作パネル"]');
 panel.value = 'compact';
 panel.dispatchEvent(new document.defaultView.Event('change'));
 assert.equal(ctx.settings.panel, 'compact');
 void root;
 cleanup();
});

test('timer and statistics pages mirror preview toggles', () => {
 const { document, ctx, cleanup } = mount();
 const body = document.getElementById('settings');
 appendTimerSettings(body, document);
 const timer = body.querySelector('input[type=checkbox]');
 timer.checked = true;
 timer.dispatchEvent(new document.defaultView.Event('change'));
 assert.equal(ctx.settings.timer, true);
 const position = body.querySelector('select[aria-label="タイマー位置"]');
 position.value = 'top';
 position.dispatchEvent(new document.defaultView.Event('change'));
 assert.equal(ctx.settings.timerPosition, 'top');

 const statsBody = document.getElementById('settings');
 statsBody.replaceChildren();
 appendStatsSettings(statsBody, document);
 const statsToggle = statsBody.querySelector('input[type=checkbox]');
 statsToggle.checked = true;
 statsToggle.dispatchEvent(new document.defaultView.Event('change'));
 assert.equal(ctx.settings.stats, true);
 cleanup();
});

test('account, admin, broadcast, preset, display and layout screens build', () => {
 const { document, cleanup } = mount();
 const fresh = () => { const div = document.createElement('div'); document.body.append(div); return div; };
 const account = fresh();
 appendAccountScreen(account, document);
 const admin = fresh();
 appendAdminScreen(admin, document);
 const broadcast = fresh();
 appendBroadcastScreen(broadcast, document);
 const presets = fresh();
 appendPresetScreen(presets, document);
 const display = fresh();
 appendDisplaySettings(display, document);
 const layout = fresh();
 appendLayoutEditor(layout, document);
 assert.ok(account.textContent.includes('Google'));
 assert.ok(broadcast.textContent.includes('OBS'));
 assert.ok(presets.textContent.includes('シンプル'));
 assert.ok(layout.querySelectorAll('button[data-element]').length === 5);
 for (const node of [account, admin, broadcast, presets, display, layout]) assert.ok(node.textContent.length > 20);
 cleanup();
});

test('effect player adds and removes a preview layer', () => {
 const { document, host, root, ctx, cleanup } = mount();
 const played = playEffect(root, document, ctx.settings.animation, 'goal', document.defaultView);
 assert.equal(root.dataset.fx, 'goal');
 assert.ok(root.querySelector('.tally-fx-piece'));
 played.cancel();
 assert.equal(root.dataset.fx, undefined);
 assert.equal(host.querySelectorAll('.tally-fx').length, 0);
});
