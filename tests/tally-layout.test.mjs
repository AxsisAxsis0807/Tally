import test from 'node:test';
import assert from 'node:assert/strict';
import { LAYOUT_ELEMENTS, LAYOUT_TARGETS, LAYOUT_LIMITS, createLayoutState, moveBox, resizeBox, changeZ, resetBoxes, targetBoxes, setTargetBoxes, quantize } from '../TOOL_UI/layout.js';
import { label } from '../TOOL_UI/preview-i18n.js';

test('layout starts with separate normal and overlay boxes', () => {
 const s = createLayoutState();
 assert.equal(LAYOUT_ELEMENTS.length, 5);
 assert.equal(LAYOUT_TARGETS.length, 2);
 assert.equal(s.target, 'normal');
 assert.equal(s.snap, true);
 assert.equal(s.grid, 5);
 assert.deepEqual(targetBoxes(s, 'normal'), targetBoxes(s, 'overlay'));
 const moved = setTargetBoxes(s, 'overlay', moveBox(targetBoxes(s), 'name', 10, 10, 5, true));
 assert.notDeepEqual(targetBoxes(moved, 'normal'), targetBoxes(moved, 'overlay'));
 assert.deepEqual(targetBoxes(s, 'overlay'), targetBoxes(createLayoutState(), 'overlay'));
});

test('movement clamps inside the canvas and snaps to the grid', () => {
 const boxes = createLayoutState().boxes.normal;
 const moved = moveBox(boxes, 'value', 200, -50, 5, true);
 assert.equal(moved.value.x, 40);
 assert.equal(moved.value.y, 0);
 assert.equal(moveBox(boxes, '__proto__', 10, 10, 5, true), boxes);
 assert.equal(quantize(13, 5, true), 15);
 assert.equal(quantize(13, 5, false), 13);
 assert.equal(quantize('abc', 5, true), 0);
});

test('resize stays inside bounds and keeps the element usable', () => {
 const boxes = createLayoutState().boxes.normal;
 const wide = resizeBox(boxes, 'gauge', 500, 500, 5, true);
 assert.ok(wide.gauge.w <= 100 && wide.gauge.h <= 60);
 const tiny = resizeBox(boxes, 'gauge', 1, 1, 5, true);
 assert.equal(tiny.gauge.w, 10);
 assert.equal(tiny.gauge.h, 5);
 assert.equal(resizeBox(boxes, 'nope', 30, 30, 5, true), boxes);
});

test('stacking order changes without losing values and reset restores defaults', () => {
 let boxes = createLayoutState().boxes.normal;
 const base = boxes.value.z;
 boxes = changeZ(boxes, 'value', 1);
 assert.ok(boxes.value.z > base);
 const top = boxes.value.z;
 boxes = changeZ(boxes, 'value', -1);
 assert.ok(boxes.value.z < top);
 assert.equal(changeZ(boxes, 'nope', 1), boxes);
 const reset = resetBoxes(boxes);
 assert.deepEqual(reset, createLayoutState().boxes.normal);
});

test('all layout labels exist in five languages', () => {
 assert.equal(LAYOUT_LIMITS.grid.initial, 5);
 for (const lang of ['ja','en','ko','zh','es']) {
  for (const key of ['ly_note','ly_normal','ly_overlay','ly_snap','ly_grid','ly_size','ly_width','ly_height','ly_front','ly_back','ly_reset','ly_independent']) assert.notEqual(label(lang, key), key);
  for (const id of LAYOUT_ELEMENTS) assert.notEqual(label(lang, 'ly_' + id), 'ly_' + id);
 }
});
