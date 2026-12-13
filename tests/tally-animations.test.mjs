import test from 'node:test';
import assert from 'node:assert/strict';
import { ANIMATION_EVENTS, ANIMATION_TYPES, ANIMATION_LIMITS, createAnimations, createAnimationSettings, normalizeAnimationNumber, effectFor, eventForState, particleLayout } from '../TOOL_UI/animations.js';
import { label } from '../TOOL_UI/preview-i18n.js';

test('five independent animation events with distinct default types', () => {
 const a = createAnimations();
 assert.equal(ANIMATION_EVENTS.length, 5);
 assert.deepEqual(Boolean(a.goal), true);
 assert.equal(a.checkpoint.type, 'ripple');
 assert.equal(a.goal.type, 'confetti');
 assert.equal(a.failure.type, 'shake');
 a.goal.type = 'burst';
 assert.equal(createAnimations().goal.type, 'confetti');
 const b = createAnimations();
 assert.notEqual(a.goal, b.goal);
 assert.equal(a.checkpoint.enabled, true);
});

test('every event offers its own types including a none option', () => {
 for (const event of ANIMATION_EVENTS) {
  assert.ok(ANIMATION_TYPES[event].length >= 3);
  assert.ok(ANIMATION_TYPES[event].includes('none'));
 }
});

test('numeric normalization is bounded, stepped and ignores empty input', () => {
 for (const [key, rule] of Object.entries(ANIMATION_LIMITS)) {
  assert.equal(normalizeAnimationNumber(key, '', rule.initial, true), rule.initial);
  assert.equal(normalizeAnimationNumber(key, 'abc', rule.initial, true), rule.initial);
  assert.equal(normalizeAnimationNumber(key, rule.max + 100, rule.initial, true), rule.max);
  assert.equal(normalizeAnimationNumber(key, rule.min - 100, rule.initial, true), rule.min);
  assert.equal(normalizeAnimationNumber(key, rule.max + 100, rule.initial, false), rule.initial);
 }
 assert.equal(normalizeAnimationNumber('__proto__', 5, 9, true), 9);
 assert.equal(normalizeAnimationNumber('duration', 560, 600, true), 550);
 assert.equal(normalizeAnimationNumber('duration', 601, 600, true), 600);
 assert.equal(normalizeAnimationNumber('speed', 2, 1, true), 2);
});

test('disabled, unknown and none effects never play', () => {
 const a = createAnimations();
 assert.equal(effectFor(a, 'checkpoint').type, 'ripple');
 a.checkpoint.enabled = false;
 assert.equal(effectFor(a, 'checkpoint'), null);
 a.checkpoint.enabled = true;
 a.checkpoint.type = 'none';
 assert.equal(effectFor(a, 'checkpoint'), null);
 a.checkpoint.type = 'bogus';
 assert.equal(effectFor(a, 'checkpoint').type, 'ripple');
 assert.equal(effectFor(a, '__proto__'), null);
 assert.equal(effectFor({}, 'goal'), null);
});

test('effect duration applies speed and intensity and colour stay bounded', () => {
 const a = createAnimations();
 a.goal.duration = 1200;
 a.goal.speed = 2;
 const fx = effectFor(a, 'goal');
 assert.equal(fx.duration, 600);
 assert.equal(fx.color, '#22C55E');
 a.goal.color = 'red';
 assert.equal(effectFor(a, 'goal').color, '#22C55E');
 a.goal.intensity = 500;
 assert.equal(effectFor(a, 'goal').intensity, ANIMATION_LIMITS.intensity.max);
});

test('state to event mapping only covers achievement states', () => {
 assert.equal(eventForState('checkpoint'), 'checkpoint');
 assert.equal(eventForState('success'), 'goal');
 assert.equal(eventForState('failure'), 'failure');
 for (const state of ['normal','checkpointNear','goalNear','failureNear']) assert.equal(eventForState(state), null);
});

test('particle layout is deterministic, bounded and scaled by intensity', () => {
 const a = particleLayout('goal', 70);
 const b = particleLayout('goal', 70);
 assert.deepEqual(a, b);
 assert.ok(a.length >= 1 && a.length <= 40);
 for (const piece of a) {
  assert.ok(piece.left >= 0 && piece.left <= 100);
  assert.ok(piece.delay >= 0 && piece.delay < 1);
  assert.ok(Number.isInteger(piece.rotate));
 }
 assert.ok(particleLayout('goal', 100).length > particleLayout('goal', 0).length);
 assert.equal(particleLayout('goal', 0, 0).length, 0);
});

test('all new effect labels exist in both test languages', () => {
 for (const lang of ['ja','en','ko','zh','es']) {
  for (const key of ['tallyAnimationTitle','anim_note','anim_enabled','anim_type','anim_speed','anim_duration','anim_intensity','anim_color','anim_preview','anim_reset','fx_pop','fx_confetti','fx_none']) {
   assert.notEqual(label(lang, key), key);
  }
  for (const event of ANIMATION_EVENTS) assert.notEqual(label(lang, 'anim_' + event), 'anim_' + event);
 }
});
