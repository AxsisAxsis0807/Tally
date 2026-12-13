import { el, noteText, checkboxRow, numberInput, sampleButton, row, group } from './ui-kit.js';
import { getPreviewContext } from './preview-registry.js';
import { LAYOUT_ELEMENTS, LAYOUT_TARGETS, LAYOUT_LIMITS, createLayoutState, moveBox, resizeBox, changeZ, resetBoxes, targetBoxes, setTargetBoxes } from './layout.js';
import { label } from './preview-i18n.js';
import { createControlRow } from './control-row.js';

export function appendLayoutEditor(parent, doc) {
 const p = getPreviewContext(doc);
 const t = (key) => label(doc.documentElement.lang, key);
 if (!p) { parent.append(noteText(doc, t('anim_no_preview'))); return; }
 if (!p.toolSettings.layout) p.toolSettings.layout = createLayoutState();
 const state = p.toolSettings.layout;
 let selected = LAYOUT_ELEMENTS[0];
 let boxes = targetBoxes(state);

 const rebuild = () => {
  parent.replaceChildren();
  boxes = targetBoxes(state);
  parent.append(noteText(doc, t('ly_note')));

  const tabs = el(doc, 'div');
  tabs.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:8px 0';
  for (const target of LAYOUT_TARGETS) {
   const tab = sampleButton(doc, t('ly_' + target), () => { state.target = target; rebuild(); });
   tab.setAttribute('aria-pressed', String(state.target === target));
   if (state.target === target) tab.style.outline = '2px solid var(--mui-accent)';
   tabs.append(tab);
  }
  parent.append(tabs);

  const canvas = el(doc, 'div');
  canvas.className = 'tally-layout-canvas';
  canvas.style.cssText = 'position:relative;aspect-ratio:16/9;border:1px dashed var(--mui-border);border-radius:10px;background:var(--mui-bg-subtle);overflow:hidden;min-width:0;touch-action:none';
  canvas.setAttribute('role', 'group');
  canvas.setAttribute('aria-label', t('ly_canvas'));

  const geometry = () => canvas.getBoundingClientRect();
  for (const id of LAYOUT_ELEMENTS) {
   const box = boxes[id];
   const chip = el(doc, 'button', t('ly_' + id));
   chip.type = 'button';
   chip.dataset.element = id;
   chip.style.cssText = 'position:absolute;display:grid;place-items:center;font:inherit;font-size:.75rem;color:var(--mui-text);background:color-mix(in srgb,var(--mui-accent) 22%,transparent);border:1px solid ' + (id === selected ? 'var(--mui-accent)' : 'var(--mui-border)') + ';border-radius:6px;padding:2px;overflow:hidden;cursor:move;touch-action:none;min-width:0;min-height:0';
   const place = () => {
    chip.style.left = box.x + '%';
    chip.style.top = box.y + '%';
    chip.style.width = box.w + '%';
    chip.style.height = box.h + '%';
    chip.style.zIndex = String(box.z);
   };
   place();
   chip.addEventListener('click', () => { selected = id; rebuild(); });
   chip.addEventListener('pointerdown', (event) => {
    if (event.button && event.button !== 0) return;
    event.preventDefault();
    selected = id;
    const rect = geometry();
    const start = { x: event.clientX, y: event.clientY, box: { ...box } };
    chip.setPointerCapture(event.pointerId);
    const move = (ev) => {
     const dx = ((ev.clientX - start.x) / rect.width) * 100;
     const dy = ((ev.clientY - start.y) / rect.height) * 100;
     boxes = moveBox(boxes, id, start.box.x + dx, start.box.y + dy, state.grid, state.snap);
     Object.assign(box, boxes[id]);
     place();
    };
    const end = () => {
     chip.removeEventListener('pointermove', move);
     chip.removeEventListener('pointerup', end);
     chip.removeEventListener('pointercancel', end);
     setTargetBoxes(state, state.target, boxes);
     rebuild();
    };
    chip.addEventListener('pointermove', move);
    chip.addEventListener('pointerup', end);
    chip.addEventListener('pointercancel', end);
   });
   canvas.append(chip);
  }
  parent.append(canvas);

  parent.append(checkboxRow(doc, t('ly_snap'), state.snap, (value) => { state.snap = value; rebuild(); }));
  const gridRow = row(doc, t('ly_grid'));
  gridRow.append(numberInput(doc, t('ly_grid'), state.grid, (value) => { state.grid = value; rebuild(); }, LAYOUT_LIMITS.grid));
  parent.append(gridRow);

  const sizeGroup = group(doc, t('ly_size') + ': ' + t('ly_' + selected), true);
  sizeGroup.append(createControlRow(doc, 'width', t('ly_width'), boxes[selected].w, LAYOUT_LIMITS, (value) => {
   boxes = resizeBox(boxes, selected, Number(value), boxes[selected].h, state.grid, state.snap);
   setTargetBoxes(state, state.target, boxes);
   rebuild();
  }));
  sizeGroup.append(createControlRow(doc, 'height', t('ly_height'), boxes[selected].h, LAYOUT_LIMITS, (value) => {
   boxes = resizeBox(boxes, selected, boxes[selected].w, Number(value), state.grid, state.snap);
   setTargetBoxes(state, state.target, boxes);
   rebuild();
  }));
  const order = el(doc, 'div');
  order.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:8px 0';
  order.append(sampleButton(doc, t('ly_front'), () => { boxes = changeZ(boxes, selected, 1); setTargetBoxes(state, state.target, boxes); rebuild(); }),
   sampleButton(doc, t('ly_back'), () => { boxes = changeZ(boxes, selected, -1); setTargetBoxes(state, state.target, boxes); rebuild(); }));
  sizeGroup.append(order);
  parent.append(sizeGroup);

  const actions = el(doc, 'div');
  actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px';
  actions.append(sampleButton(doc, t('ly_reset'), () => { boxes = resetBoxes(); setTargetBoxes(state, state.target, boxes); rebuild(); }));
  parent.append(actions);
  parent.append(noteText(doc, t('ly_independent')));
 };
 rebuild();
}
