// Slider + number input kept in sync. Both are visual-preview controls only.
import { el, row, sampleButton } from './ui-kit.js';
export function createControlRow(doc, key, caption, value, limits, onChange, zeroLabel) {
 const rule = limits[key];
 const r = row(doc, caption);
 if (zeroLabel && rule.min === 0) {
  const hint = el(doc, 'small', zeroLabel);
  hint.style.cssText = 'color:var(--mui-text-muted)';
  r.append(hint);
 }
 const slider = el(doc, 'input');
 slider.type = 'range';
 slider.className = 'mui-slider';
 const number = el(doc, 'input');
 number.type = 'number';
 number.style.cssText = 'width:100%;min-width:0;font:inherit';
 for (const input of [slider, number]) {
  input.min = String(rule.min);
  input.max = String(rule.max);
  input.step = String(rule.step);
  input.value = String(value);
  input.setAttribute('aria-label', caption);
 }
 const commit = (raw) => {
  const next = onChange(raw);
  slider.value = String(next);
  number.value = String(next);
 };
 slider.addEventListener('input', () => commit(slider.value));
 number.addEventListener('change', () => commit(number.value));
 const reset = sampleButton(doc, '⟲', () => commit(rule.initial));
 reset.setAttribute('aria-label', caption + ' reset');
 r.append(slider, number, reset);
 return r;
}
