// U14: advanced free-placement model. Standard layout stays the default; the
// normal view and the broadcast overlay keep separate boxes.
export const LAYOUT_ELEMENTS = Object.freeze(['name','value','gauge','controls','timer']);
export const LAYOUT_TARGETS = Object.freeze(['normal','overlay']);
const DEFAULT_BOXES = Object.freeze({
 name: Object.freeze({ x: 50, y: 14, w: 60, h: 12, z: 1 }),
 value: Object.freeze({ x: 50, y: 36, w: 60, h: 24, z: 2 }),
 gauge: Object.freeze({ x: 50, y: 60, w: 70, h: 8, z: 3 }),
 controls: Object.freeze({ x: 50, y: 76, w: 60, h: 14, z: 4 }),
 timer: Object.freeze({ x: 50, y: 4, w: 50, h: 8, z: 5 })
});
export const LAYOUT_LIMITS = Object.freeze({
 grid: Object.freeze({ min: 1, max: 20, step: 1, initial: 5 }),
 width: Object.freeze({ min: 10, max: 100, step: 1, initial: 60 }),
 height: Object.freeze({ min: 4, max: 60, step: 1, initial: 24 })
});
export function createLayoutBoxes() {
 return Object.fromEntries(LAYOUT_ELEMENTS.map((id) => [id, { ...DEFAULT_BOXES[id] }]));
}
export function createLayoutState() {
 return { snap: true, grid: LAYOUT_LIMITS.grid.initial, target: 'normal', boxes: { normal: createLayoutBoxes(), overlay: createLayoutBoxes() } };
}
function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
export function quantize(value, grid, snap) {
 const n = clamp(Number(value) || 0, 0, 100);
 return snap ? Math.round(n / grid) * grid : Math.round(n);
}
export function moveBox(boxes, id, x, y, grid, snap) {
 if (!Object.hasOwn(boxes, id)) return boxes;
 const box = boxes[id];
 return { ...boxes, [id]: { ...box, x: quantize(clamp(x, 0, 100 - box.w), grid, snap), y: quantize(clamp(y, 0, 100 - box.h), grid, snap) } };
}
export function resizeBox(boxes, id, w, h, grid, snap) {
 if (!Object.hasOwn(boxes, id)) return boxes;
 const box = boxes[id];
 const width = snap ? Math.max(grid, quantize(w, grid, true)) : clamp(w, 10, 100);
 const height = snap ? Math.max(grid, quantize(h, grid, true)) : clamp(h, 4, 100);
 return { ...boxes, [id]: { ...box, w: clamp(width, 10, 100 - box.x), h: clamp(height, 4, 60) } };
}
export function changeZ(boxes, id, direction) {
 if (!Object.hasOwn(boxes, id)) return boxes;
 const values = Object.values(boxes).map((box) => box.z);
 const z = direction > 0 ? Math.max(...values) + 1 : Math.min(...values) - 1;
 return { ...boxes, [id]: { ...boxes[id], z } };
}
export function resetBoxes(boxes) { return createLayoutBoxes(); }
export function targetBoxes(state, target = state.target) {
 return state.boxes[LAYOUT_TARGETS.includes(target) ? target : 'normal'];
}
export function setTargetBoxes(state, target, boxes) {
 const key = LAYOUT_TARGETS.includes(target) ? target : 'normal';
 return { ...state, boxes: { ...state.boxes, [key]: boxes } };
}
