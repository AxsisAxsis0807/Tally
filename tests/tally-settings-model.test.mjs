import test from 'node:test';
import assert from 'node:assert/strict';
import { END_CONDITIONS, LIMIT_KEYS, LOCK_KEYS, STAT_ITEMS, BACKGROUNDS, ALIGNMENTS, DISPLAY_LIMITS, createToolSettings, createDisplaySettings, normalizeDisplayNumber, toggleInterval, addManualCheckpoint, removeManualCheckpoint, moveStat, orderedStats } from '../TOOL_UI/settings-model.js';
import { label } from '../TOOL_UI/preview-i18n.js';

test('default tool settings are independent per mount', () => {
 const a = createToolSettings();
 const b = createToolSettings();
 assert.equal(a.counter.mainGoal, 100);
 assert.equal(a.counter.subEnabled, false);
 assert.equal(a.counter.endCondition, 'either');
 assert.equal(a.timer.show, false);
 assert.equal(a.stats.enabled, false);
 assert.equal(a.lock.reset, false);
 a.counter.mainName = 'RP';
 a.limits = { overGoal: true };
 assert.equal(b.counter.mainName, 'WIN');
 assert.equal(a.limits.overGoal, true);
 assert.equal(b.limits, undefined);
 a.checkpoint.manual.push({ value: 1, name: 'X', color: '#000000' });
 assert.equal(b.checkpoint.manual.length, 2);
 assert.equal(END_CONDITIONS.length, 5);
 assert.equal(LIMIT_KEYS.length, 4);
 assert.equal(LOCK_KEYS.length, 6);
 assert.equal(STAT_ITEMS.length, 9);
 const d = createDisplaySettings();
 assert.equal(d.background, 'normal');
 assert.equal(d.panel, false);
 assert.equal(d.paddingY, 0);
 assert.equal(BACKGROUNDS.length, 4);
 assert.equal(ALIGNMENTS.length, 3);
});

test('display numbers are bounded, stepped and default to automatic zero', () => {
 for (const [key, rule] of Object.entries(DISPLAY_LIMITS)) {
  assert.equal(normalizeDisplayNumber(key, '', rule.initial, true), rule.initial);
  assert.equal(normalizeDisplayNumber(key, 'abc', rule.initial, true), rule.initial);
  assert.equal(normalizeDisplayNumber(key, rule.max + 100, rule.initial, true), rule.max);
  assert.equal(normalizeDisplayNumber(key, rule.min - 100, rule.initial, true), rule.min);
  assert.equal(normalizeDisplayNumber(key, 999, rule.initial, false), rule.initial);
 }
 assert.equal(normalizeDisplayNumber('paddingY', 25, 0, true), 24);
 assert.equal(normalizeDisplayNumber('__proto__', 4, 7, true), 7);
});

test('checkpoint intervals keep at least one entry and stay ordered', () => {
 let s = createToolSettings().checkpoint;
 s = toggleInterval(s, 50);
 assert.deepEqual(s.intervals, [25, 75]);
 s = toggleInterval(s, 30);
 assert.deepEqual(s.intervals, [25, 30, 75]);
 const single = { ...s, intervals: [25] };
 assert.deepEqual(toggleInterval(single, 25).intervals, [25]);
});

test('manual checkpoints are bounded, validated and sorted', () => {
 let s = createToolSettings().checkpoint;
 s = addManualCheckpoint(s, { value: 5.6, name: 'RP', color: '#ab12ff' });
 assert.deepEqual(s.manual[0], { value: 6, name: 'RP', color: '#AB12FF' });
 s = addManualCheckpoint(s, { value: -3, name: '', color: 'red' });
 assert.deepEqual(s.manual[0], { value: 0, name: 'WIN', color: '#60A5FA' });
 s = removeManualCheckpoint(s, 0);
 assert.equal(s.manual.length, 3);
 assert.equal(removeManualCheckpoint(s, 99), s);
 let full = { ...s, manual: Array.from({ length: 12 }, (_, i) => ({ value: i, name: 'W', color: '#60A5FA' })) };
 assert.equal(addManualCheckpoint(full, { value: 99, name: 'W', color: '#60A5FA' }).manual.length, 12);
});

test('statistics order moves without losing items', () => {
 let s = createToolSettings().stats;
 const ids = () => orderedStats(s).map((item) => item.id);
 assert.deepEqual(ids(), [...STAT_ITEMS]);
 s = moveStat(s, 'winRate', 1);
 assert.deepEqual(ids().slice(0, 2), ['totalMatches', 'winRate']);
 s = moveStat(s, 'winRate', -1);
 assert.deepEqual(ids(), [...STAT_ITEMS]);
 const before = orderedStats(s);
 assert.equal(moveStat(s, 'winRate', -1), s);
 assert.equal(moveStat(s, '__proto__', 1), s);
 assert.deepEqual(orderedStats(s), before);
});

test('all new U11 labels exist in five languages', () => {
 const keys = ['ct_main', 'ct_sub', 'ct_mainGoal', 'ct_subGoal', 'ct_subEnabled', 'ct_side', 'ct_panel', 'ct_endCondition', 'ct_limits', 'ct_overGoal', 'ct_negative', 'ct_decimals', 'ct_resetConfirm', 'cp_enabled', 'cp_auto', 'cp_manual', 'cp_add', 'cp_value', 'cp_label', 'tm_show', 'tm_position', 'tm_autoStart', 'tm_elapsed', 'tm_splits', 'st_enabled', 'st_items', 'st_show', 'st_up', 'st_down', 'lk_reset', 'lk_direct', 'lk_goal', 'lk_preset', 'lk_design', 'lk_shortcuts'];
 for (const lang of ['ja','en','ko','zh','es']) {
  for (const key of keys) assert.notEqual(label(lang, key), key);
  for (const value of END_CONDITIONS) assert.notEqual(label(lang, 'end_' + value), 'end_' + value);
  for (const value of STAT_ITEMS) assert.notEqual(label(lang, 'st_' + value), 'st_' + value);
  for (const value of LOCK_KEYS) assert.notEqual(label(lang, 'lk_' + value), 'lk_' + value);
  for (const value of BACKGROUNDS) assert.notEqual(label(lang, 'bg_' + value), 'bg_' + value);
  for (const value of ALIGNMENTS) assert.notEqual(label(lang, 'align_' + value), 'align_' + value);
  for (const key of ['ds_note','ds_background','ds_align','ds_panel','ds_panelOpacity','ds_spacing','ds_paddingY','ds_paddingX','ds_gap','ds_text','ds_textShadow']) assert.notEqual(label(lang, key), key);
 }
});
