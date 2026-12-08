// Shared settings controls: every settings page is built from these so the
// look and behaviour stay identical across tools.
import { el } from '../core/dom.js';

export function sectionHeading(text) {
  return el('h3', { class: 'mui-section-title', text });
}

export function note(text, tone) {
  return el('p', { class: `mui-note${tone ? ` mui-note--${tone}` : ''}`, text });
}

export function badge(text) {
  return el('span', { class: 'mui-badge', text });
}

export function row(label, control, options = {}) {
  const main = el('div', { class: 'mui-row__main' }, [
    el('span', { class: 'mui-row__label', text: label }),
    options.hint ? el('span', { class: 'mui-row__hint', text: options.hint }) : null,
    options.status ? el('span', { class: 'mui-row__status' }, badge(options.status)) : null,
  ]);
  return el('div', { class: 'mui-row' }, [main, el('div', { class: 'mui-row__control' }, control)]);
}

export function switchControl({ checked, onChange, label }) {
  const button = el('button', {
    class: 'mui-switch',
    type: 'button',
    attrs: { role: 'switch', 'aria-checked': checked ? 'true' : 'false', 'aria-label': label || '' },
  }, el('span', { class: 'mui-switch__thumb' }));
  button.addEventListener('click', () => {
    const next = button.getAttribute('aria-checked') !== 'true';
    button.setAttribute('aria-checked', next ? 'true' : 'false');
    onChange(next);
  });
  return button;
}

export function toggleRow({ label, hint, status, checked, onChange }) {
  return row(label, switchControl({ checked, onChange, label }), { hint, status });
}

export function selectControl({ value, options, onChange, label }) {
  const select = el('select', { class: 'mui-select', attrs: { 'aria-label': label || '' } });
  for (const option of options) {
    const node = el('option', { value: option.value, text: option.label });
    if (option.value === value) node.selected = true;
    select.appendChild(node);
  }
  select.addEventListener('change', () => onChange(select.value));
  return select;
}

export function selectRow({ label, hint, status, value, options, onChange }) {
  return row(label, selectControl({ value, options, onChange, label }), { hint, status });
}

export function sliderRow({ label, hint, status, value, min, max, step = 1, unit = '', onChange }) {
  const output = el('output', { class: 'mui-slider__value', text: `${value}${unit}` });
  const input = el('input', {
    class: 'mui-slider',
    type: 'range',
    min: String(min),
    max: String(max),
    step: String(step),
    value: String(value),
    attrs: { 'aria-label': label },
  });
  input.addEventListener('input', () => {
    const next = Number(input.value);
    output.textContent = `${next}${unit}`;
    onChange(next);
  });
  return row(label, el('div', { class: 'mui-slider-wrap' }, [input, output]), { hint, status });
}

export function colorRow({ label, hint, status, value, onChange }) {
  const input = el('input', { class: 'mui-color', type: 'color', value, attrs: { 'aria-label': label } });
  input.addEventListener('input', () => onChange(input.value));
  return row(label, input, { hint, status });
}

export function button(label, onClick, options = {}) {
  const node = el('button', {
    class: `mui-button${options.variant ? ` mui-button--${options.variant}` : ''}`,
    type: 'button',
    text: label,
  });
  node.addEventListener('click', onClick);
  if (options.disabled) node.setAttribute('disabled', '');
  return node;
}

export function buttonRow(children) {
  return el('div', { class: 'mui-button-row' }, children);
}
